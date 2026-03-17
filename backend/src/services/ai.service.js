/**
 * AI Service
 * Uses Groq API to generate structured pre-sales document content.
 * Injects knowledge base reference material and strict formatting rules.
 */
const Groq = require('groq-sdk');
const { GROQ_API_KEY, GROQ_MODEL } = require('../config/env');
const knowledgeBase = require('./knowledge-base.service');
const logger = require('../utils/logger');

class AIService {
  constructor() {
    this.client = new Groq({ apiKey: GROQ_API_KEY });
    this.model = GROQ_MODEL || 'llama-3.3-70b-versatile';
  }

  /**
   * Generate a complete pre-sales document structure from client input
   * @param {Object} params
   * @param {string} params.clientInput — transcribed/raw text from client
   * @param {string} params.clientName — client company name
   * @param {string} params.projectName — project/proposal name
   * @param {string} [params.additionalNotes] — optional extra context
   * @returns {Promise<Object>} structured document sections as JSON
   */
  async generateDocument({ clientInput, clientName, projectName, additionalNotes = '' }) {
    // Get relevant knowledge base content (filtered by keywords)
    const referenceContent = knowledgeBase.getRelevantContent(
      `${clientInput} ${projectName} ${additionalNotes}`
    );

    const systemPrompt = `You are an expert enterprise pre-sales document generator.
You MUST follow these STRICT rules:
1. The reference documents below are the ABSOLUTE source of truth for structure, tone, and terminology.
2. DO NOT hallucinate or invent information not provided by the client or reference documents.
3. DO NOT change the section structure — follow it EXACTLY.
4. Reuse terminology, phrasing patterns, and workflow descriptions from the reference documents.
5. Adapt the reference patterns to match the client's specific requirements.
6. Write in a professional, confident, consultative tone.
7. Each section must be detailed, specific, and actionable — not generic filler.

REFERENCE DOCUMENTS (source of truth):
${referenceContent || 'No reference documents loaded. Generate based on industry best practices.'}

You must return a valid JSON object with the following structure. Each field must contain well-written, detailed content (multiple paragraphs where appropriate):
{
  "coverPage": {
    "title": "string — proposal title",
    "subtitle": "string — one-line description",
    "clientName": "string",
    "date": "string — formatted date",
    "preparedBy": "string — your company name"
  },
  "clientOverview": "string — detailed overview of the client and their business context",
  "requirementsUnderstanding": "string — thorough analysis demonstrating deep understanding of client needs",
  "proposedSolution": "string — comprehensive solution description with key features and benefits",
  "workflow": "string — step-by-step process/workflow including phases",
  "timeline": [
    { "phase": "string", "duration": "string", "deliverables": "string" }
  ],
  "techStack": [
    { "category": "string", "technologies": "string", "purpose": "string" }
  ],
  "communicationPlan": "string — communication cadence, tools, escalation paths",
  "pricingEstimate": "string — pricing tiers or estimate ranges (mark as 'Available upon request' if insufficient info)",
  "conclusion": "string — strong closing statement with call to action"
}`;

    const userPrompt = `Generate a professional pre-sales proposal document for:

CLIENT NAME: ${clientName}
PROJECT/PROPOSAL NAME: ${projectName}

CLIENT REQUIREMENTS AND CONTEXT:
${clientInput}

${additionalNotes ? `ADDITIONAL NOTES:\n${additionalNotes}` : ''}

Generate a comprehensive, enterprise-grade pre-sales document following the exact JSON structure specified. Ensure every section is detailed, specific to this client, and follows the reference document patterns.`;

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
