/**
 * AI Service
 * Uses Groq API to generate structured pre-sales document content.
 * Injects knowledge base reference material and strict formatting rules.
 */
const Groq = require('groq-sdk');
const { GROQ_API_KEY, GROQ_MODEL } = require('../config/env');
const knowledgeBase = require('./knowledge-base.service');
const logger = require('../utils/logger');
const { apiDataAsBulletList } = require('../utils/data-mapper');

class AIService {
  constructor() {
    this.client = new Groq({ apiKey: GROQ_API_KEY });
    this.model = GROQ_MODEL || 'llama-3.3-70b-versatile';
  }

  _extractKbStyleHints(referenceContent) {
    const raw = typeof referenceContent === 'string' ? referenceContent : '';
    if (!raw.trim()) return '';

    // Keep short lines as "style cues" only; drop long paragraphs to reduce copy risk.
    const lines = raw
      .split('\n')
      .map(l => l.trim())
      .filter(Boolean)
      .filter(l => l.length <= 120)
      .slice(0, 60);

    return lines.join('\n');
  }

  _validateInputs(params) {
    const errors = [];

    const clientInput = typeof params.clientInput === 'string' ? params.clientInput.trim() : '';
    const clientName = typeof params.clientName === 'string' ? params.clientName.trim() : '';
    const projectName = typeof params.projectName === 'string' ? params.projectName.trim() : '';

    if (!clientName) errors.push('clientName is required.');
    if (!projectName) errors.push('projectName is required.');
    if (!clientInput) errors.push('clientInput is required (text content after upload/transcription).');

    if (params.additionalNotes !== undefined && params.additionalNotes !== null && typeof params.additionalNotes !== 'string') {
      errors.push('additionalNotes must be a string when provided.');
    }

    if (params.apiData !== undefined && params.apiData !== null) {
      const isObject = typeof params.apiData === 'object' && !Array.isArray(params.apiData);
      if (!isObject) errors.push('apiData must be an object when provided.');
    }

    const documentType = typeof params.documentType === 'string' ? params.documentType.trim() : '';
    const normalizedDocumentType = documentType || 'pre-sales';

    if (!['pre-sales', 'technical-approach'].includes(normalizedDocumentType)) {
      errors.push('documentType must be either "pre-sales" or "technical-approach" when provided.');
    }

    if (errors.length > 0) {
      const message = errors.join(' ');
      const err = new Error(message);
      err.code = 'VALIDATION_ERROR';
      throw err;
    }

    return {
      clientInput,
      clientName,
      projectName,
      additionalNotes: (typeof params.additionalNotes === 'string' ? params.additionalNotes : '').trim(),
      documentType: normalizedDocumentType,
      apiData: params.apiData || null,
    };
  }

  /**
   * Generate a complete pre-sales document structure from client input
   * @param {Object} params
   * @param {string} params.clientInput — transcribed/raw text from client
   * @param {string} params.clientName — client company name
   * @param {string} params.projectName — project/proposal name
   * @param {string} [params.additionalNotes] — optional extra context
   * @param {('pre-sales'|'technical-approach')} [params.documentType]
   * @param {Object} [params.apiData] — dynamic API data (already fetched by upstream system)
   * @returns {Promise<Object>} structured document sections as JSON
   */
  async generateDocument(params) {
    const { clientInput, clientName, projectName, additionalNotes, documentType, apiData } = this._validateInputs(params);

    // Get relevant knowledge base content (filtered by keywords)
    const referenceContent = knowledgeBase.getRelevantContent(
      `${clientInput} ${projectName} ${additionalNotes}`,
      documentType
    );
    const kbStyleHints = this._extractKbStyleHints(referenceContent);
    const apiDataBullets = apiData ? apiDataAsBulletList(apiData) : '';

    const systemPrompt = `You are an expert enterprise document generator.

CRITICAL SOURCE-OF-TRUTH ORDER (highest to lowest priority):
1) Client Input (directly provided by the user / transcription)
2) API / Dynamic Data (explicitly provided structured fields)
3) Knowledge Base (STYLE + STRUCTURE ONLY; never as factual content)

NON-NEGOTIABLE RULES (anti-hallucination + no assumptions):
- Only write facts that are explicitly present in Client Input or API / Dynamic Data.
- If required information is missing, say it is "Not provided" OR omit the section (see conditional sections rule).
- Do NOT invent company details, numbers, timelines, tools, pricing, scope, or deliverables.
- Do NOT copy or quote any text from the Knowledge Base into the output. The KB is ONLY a style/format reference.
- Never output raw API keys/field names (e.g., total_amount, created_at). Use human-readable labels only.
- Resolve conflicts using priority: Client Input > API / Dynamic Data > Knowledge Base (style only).

CONTEXT INTERPRETATION STEP (internal; do not output):
- Extract a list of client-specific facts and constraints from Client Input.
- Merge in API / Dynamic Data values (as supplemental facts) ONLY when not conflicting.
- Determine which sections are relevant and should be included.

OUTPUT QUALITY:
- Be concise and professional (no generic filler, no repetition).
- Make it feel custom to the client by referencing only provided details.

KNOWLEDGE BASE STYLE HINTS (structure/tone examples only — DO NOT COPY CONTENT):
${kbStyleHints || 'No KB style hints available.'}

You must return a valid JSON object.

Backward-compatibility requirement:
- Always include the legacy fields used by the current DOC generator.
- Additionally, include standardized sections fields so the system can render a cleaner, consistent structure.

JSON SCHEMA (include all keys; content may be empty/omitted where noted):
{
  "coverPage": {
    "title": "string",
    "subtitle": "string",
    "clientName": "string",
    "date": "string",
    "preparedBy": "string"
  },

  // Standardized sections (preferred)
  "executiveSummary": "string (omit or set to '' if not enough info)",
  "clientRequirements": "string (only what the client stated; bullets allowed)",
  "solutionDetails": "string (only what is supported by client+API data)",
  "scopeOfWork": "string (omit if not provided)",
  "deliverables": "string (omit if not provided)",
  "assumptions": "string (ONLY if explicitly stated by client or API; otherwise omit)",
  "nextSteps": "string (concrete next steps based on provided info; no invented timelines)",

  // Legacy fields (keep for existing workflows)
  "clientOverview": "string",
  "requirementsUnderstanding": "string",
  "proposedSolution": "string",
  "workflow": "string",
  "timeline": [ { "phase": "string", "duration": "string", "deliverables": "string" } ],
  "techStack": [ { "category": "string", "technologies": "string", "purpose": "string" } ],
  "communicationPlan": "string",
  "pricingEstimate": "string",
  "conclusion": "string"
}`;

    const docTypeInstruction = documentType === 'technical-approach'
      ? 'Generate a Technical Approach document. Emphasize approach, architecture/implementation strategy, risks/mitigations, and technical scope based only on provided facts.'
      : 'Generate a Pre-Sales document. Emphasize business context, requirements understanding, solution value, and execution plan based only on provided facts.';

    const userPrompt = `${docTypeInstruction}

Generate a professional document for:

CLIENT NAME: ${clientName}
PROJECT/PROPOSAL NAME: ${projectName}

CLIENT REQUIREMENTS AND CONTEXT:
${clientInput}

${additionalNotes ? `ADDITIONAL NOTES:\n${additionalNotes}` : ''}

API / DYNAMIC DATA (human-readable; treat as supplemental facts):
${apiDataBullets || 'None provided.'}

SECTION STANDARDIZATION RULES:
- Preferred sections order in the content you write (when relevant data exists):
  Title, Executive Summary, Client Requirements, Solution / Details, Scope of Work, Deliverables, Timeline (if available), Pricing (if available), Assumptions (only if explicitly stated), Conclusion / Next Steps.
- Only include (or only populate) sections that have supporting data from Client Input or API / Dynamic Data.

Return ONLY the JSON object matching the schema.`;

    logger.info(`Generating document via Groq (${this.model})...`);

    const completion = await this.client.chat.completions.create({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      model: this.model,
      temperature: 0.3,
      max_tokens: 8000,
      response_format: { type: 'json_object' },
    });

    const content = completion.choices[0].message.content;
    logger.info(`AI response received: ${content.length} characters`);

    try {
      const parsed = JSON.parse(content);
      return this._validateAndNormalize(parsed, clientName, projectName);
    } catch (parseError) {
      logger.error('Failed to parse AI response as JSON:', parseError.message);
      throw new Error('AI returned invalid JSON. Please try again.');
    }
  }

  /**
   * Validate and fill in any missing fields with defaults
   */
  _validateAndNormalize(data, clientName, projectName) {
    const defaults = {
      coverPage: {
        title: projectName || 'Pre-Sales Proposal',
        subtitle: `Proposal for ${clientName}`,
        clientName: clientName,
        date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
        preparedBy: 'Our Team',
      },
      executiveSummary: '',
      clientRequirements: '',
      solutionDetails: '',
      scopeOfWork: '',
      deliverables: '',
      assumptions: '',
      nextSteps: '',
      clientOverview: 'Client overview to be provided.',
      requirementsUnderstanding: 'Requirements analysis to be provided.',
      proposedSolution: 'Solution details to be provided.',
      workflow: 'Workflow details to be provided.',
      timeline: [{ phase: 'Phase 1', duration: 'TBD', deliverables: 'TBD' }],
      techStack: [{ category: 'Core', technologies: 'TBD', purpose: 'TBD' }],
      communicationPlan: 'Communication plan to be provided.',
      pricingEstimate: 'Pricing available upon request.',
      conclusion: 'Conclusion to be provided.',
    };

    // Merge with defaults for any missing fields
    const result = { ...defaults, ...data };
    result.coverPage = { ...defaults.coverPage, ...(data.coverPage || {}) };

    // Ensure timeline and techStack are arrays
    if (!Array.isArray(result.timeline)) {
      result.timeline = defaults.timeline;
    }
    if (!Array.isArray(result.techStack)) {
      result.techStack = defaults.techStack;
    }

    return result;
  }
}

module.exports = new AIService();
