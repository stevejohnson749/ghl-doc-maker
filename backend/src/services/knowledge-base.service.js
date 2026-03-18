/**
 * Knowledge Base Service
 * Loads reference PDFs at startup, extracts text, and provides
 * filtered content for AI document generation.
 */
const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const logger = require('../utils/logger');

const KB_DIR = path.join(__dirname, '../../knowledge-base');
const SUPPORTED_DOCUMENT_TYPES = ['pre-sales', 'technical-approach'];

class KnowledgeBaseService {
  constructor() {
    this.documents = [];
    this.isLoaded = false;
  }

  _isDocumentTypeFolderName(name) {
    return SUPPORTED_DOCUMENT_TYPES.includes(String(name || '').trim().toLowerCase());
  }

  _safeReadPdfFilesFromDir(dirPath) {
    if (!fs.existsSync(dirPath)) return [];
    try {
      return fs.readdirSync(dirPath)
        .filter(f => f.toLowerCase().endsWith('.pdf'))
        .map(f => path.join(dirPath, f));
    } catch {
      return [];
    }
  }

  /**
   * Load all PDFs from the knowledge-base directory
   */
  async loadAll() {
    if (!fs.existsSync(KB_DIR)) {
      fs.mkdirSync(KB_DIR, { recursive: true });
      logger.warn('Knowledge base directory created but is empty. Place reference PDFs in /knowledge-base/');
      this.isLoaded = true;
      return;
    }

    // Support both:
    // - /knowledge-base/*.pdf (legacy)
    // - /knowledge-base/pre-sales/*.pdf
    // - /knowledge-base/technical-approach/*.pdf
    const rootPdfPaths = this._safeReadPdfFilesFromDir(KB_DIR);
    const subdirs = fs.readdirSync(KB_DIR, { withFileTypes: true })
      .filter(d => d.isDirectory())
      .map(d => d.name)
      .filter(name => this._isDocumentTypeFolderName(name));

    const typedPdfPaths = subdirs.flatMap((folderName) => {
      const folderPath = path.join(KB_DIR, folderName);
      return this._safeReadPdfFilesFromDir(folderPath);
    });

    const allPdfPaths = [...rootPdfPaths, ...typedPdfPaths];

    if (allPdfPaths.length === 0) {
      logger.warn('No PDF files found in knowledge-base directory.');
      this.isLoaded = true;
      return;
    }

    for (const filePath of allPdfPaths) {
      try {
        const dataBuffer = fs.readFileSync(filePath);
        const data = await pdfParse(dataBuffer);
        const cleanedText = this._cleanText(data.text);
        const sections = this._extractSections(cleanedText);
        const relative = path.relative(KB_DIR, filePath);
        const topFolder = relative.split(path.sep)[0] || '';
        const documentType = this._isDocumentTypeFolderName(topFolder) ? topFolder : 'default';

        this.documents.push({
          filename: path.basename(filePath),
          documentType,
          text: cleanedText,
          sections,
          pageCount: data.numpages,
        });

        logger.info(`  ✓ Loaded: ${relative} (${data.numpages} pages, ${sections.length} sections)`);
      } catch (error) {
        logger.error(`  ✗ Failed to load ${filePath}: ${error.message}`);
      }
    }

    this.isLoaded = true;
  }

  /**
   * Clean extracted PDF text
   */
  _cleanText(text) {
    return text
      .replace(/\r\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\f/g, '\n\n')
      .trim();
  }

  /**
   * Extract logical sections from text
   */
  _extractSections(text) {
    const sections = [];
    const lines = text.split('\n');
    let currentSection = { title: 'Introduction', content: [] };

    for (const line of lines) {
      // Detect section headers (numbered, all-caps, or markdown-style)
      const isHeader =
        /^\d+\.?\s+[A-Z]/.test(line.trim()) ||
        /^#{1,3}\s+/.test(line.trim()) ||
        (/^[A-Z][A-Z\s]{3,}$/.test(line.trim()) && line.trim().length > 3);

      if (isHeader && currentSection.content.length > 0) {
        currentSection.content = currentSection.content.join('\n').trim();
        if (currentSection.content.length > 0) sections.push({ ...currentSection });
        currentSection = { title: line.trim(), content: [] };
      } else {
        currentSection.content.push(line);
      }
    }

    // Push last section
    currentSection.content = Array.isArray(currentSection.content)
      ? currentSection.content.join('\n').trim()
      : currentSection.content;
    if (currentSection.content.length > 0) sections.push(currentSection);

    return sections;
  }

  /**
   * Get content relevant to the given keywords (content filtering)
   * Avoids sending full PDFs to AI — only relevant paragraphs.
   */
  getRelevantContent(input, documentType = 'default') {
    if (!this.isLoaded || this.documents.length === 0) {
      return '';
    }

    const normalizedType = String(documentType || 'default').trim().toLowerCase();
    const typedDocs = this.documents.filter(d => d.documentType === normalizedType);
    const candidateDocs = typedDocs.length > 0 ? typedDocs : this.documents.filter(d => d.documentType === 'default');

    const keywords = input.toLowerCase().split(/[\s,;.!?]+/).filter(w => w.length > 2);
    const scored = [];

    for (const doc of candidateDocs) {
      const paragraphs = doc.text.split('\n\n');
      for (const para of paragraphs) {
        if (para.trim().length < 20) continue;
        const lower = para.toLowerCase();
        const matchCount = keywords.filter(kw => lower.includes(kw)).length;
        if (matchCount > 0) {
          scored.push({ text: para.trim(), score: matchCount });
        }
      }
    }

    // Sort by relevance, take top 25 paragraphs (≤ ~8000 chars)
    scored.sort((a, b) => b.score - a.score);
    const topSections = scored.slice(0, 25);
    const result = topSections.map(s => s.text).join('\n\n');

    // Cap at ~8000 characters to avoid exceeding AI token limits
    return result.substring(0, 8000);
  }

  /**
   * Get full concatenated text of all knowledge base documents
   */
  getAllContent() {
    return this.documents.map(d => d.text).join('\n\n--- DOCUMENT SEPARATOR ---\n\n');
  }

  /**
   * Get total loaded document count
   */
  getDocumentCount(documentType) {
    if (!documentType) return this.documents.length;
    const normalizedType = String(documentType).trim().toLowerCase();
    return this.documents.filter(d => d.documentType === normalizedType).length;
  }
}

module.exports = new KnowledgeBaseService();
