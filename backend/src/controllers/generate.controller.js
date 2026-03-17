/**
 * Generate Controller
 * Creates DOCX and PDF documents from AI-generated content.
 */
const { documentStore } = require('./upload.controller');
const documentService = require('../services/document.service');
const logger = require('../utils/logger');

/**
 * POST /api/generate-doc
 * Generate DOCX + PDF from processed AI content.
 */
async function handleGenerate(req, res, next) {
  try {
    const { documentId } = req.body;
    const doc = documentStore.get(documentId);

    if (!doc) {
      return res.status(404).json({
        success: false,
        error: `Document ${documentId} not found.`,
      });
    }

    if (!doc.aiContent) {
      return res.status(400).json({
        success: false,
        error: 'Document has not been processed yet. Call /api/process first.',
      });
    }

    logger.info(`Generating documents for ${documentId}...`);
    doc.status = 'generating-docs';

    try {
      const { docxPath, pdfPath } = await documentService.generate(documentId, doc.aiContent);

      doc.docxPath = docxPath;
      doc.pdfPath = pdfPath;
      doc.status = 'generated';

      documentStore.set(documentId, doc);

      logger.info(`Documents generated for ${documentId}`);

      res.json({
        success: true,
        data: {
          documentId,
          status: 'generated',
          downloads: {
            docx: `/api/download/${documentId}?format=docx`,
            pdf: `/api/download/${documentId}?format=pdf`,
          },
          message: 'Documents generated. Download via links above or upload to Google Drive.',
        },
      });
    } catch (genError) {
      doc.status = 'error';
      documentStore.set(documentId, doc);
      logger.error('Document generation failed:', genError.message);
      return res.status(500).json({
        success: false,
        error: `Document generation failed: ${genError.message}`,
      });
    }
  } catch (error) {
    next(error);
  }
}

module.exports = { handleGenerate };
