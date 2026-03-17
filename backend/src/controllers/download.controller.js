/**
 * Download Controller
 * Handles downloading generated DOCX and PDF documents, and listing documents.
 */
const path = require('path');
const fs = require('fs');
const { documentStore } = require('./upload.controller');
const logger = require('../utils/logger');

/**
 * GET /api/download/:id
 * Download DOCX or PDF
 */
function handleDownload(req, res, next) {
  try {
    const { id } = req.params;
    const { format } = req.query; // 'docx' or 'pdf'

    const doc = documentStore.get(id);

    if (!doc) {
      return res.status(404).json({ success: false, error: `Document ${id} not found.` });
    }

    if (format !== 'docx' && format !== 'pdf') {
      return res.status(400).json({ success: false, error: 'Invalid format. Use ?format=docx or ?format=pdf' });
    }

    const filePath = format === 'docx' ? doc.docxPath : doc.pdfPath;

    if (!filePath || !fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, error: `File not found for ${format} format.` });
    }

    const safeBase = `${doc.clientName}_${doc.projectName}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    const downloadName = `${safeBase}.${format}`;

    logger.info(`Downloading file: ${downloadName} (${id})`);
    
    // Set headers
    res.setHeader('Content-Type', format === 'docx' ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);

    // Stream file
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/documents
 * List all processed/in-progress documents
 */
function listDocuments(req, res, next) {
  try {
    const docs = Array.from(documentStore.values()).map(doc => ({
      id: doc.id,
      clientName: doc.clientName,
      projectName: doc.projectName,
      status: doc.status,
      fileCategory: doc.fileCategory,
      createdAt: doc.createdAt,
      hasDriveLinks: !!doc.driveLinks
    })).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({ success: true, data: docs });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/documents/:id
 * Get full details for a document
 */
function getDocumentDetails(req, res, next) {
  try {
    const { id } = req.params;
    const doc = documentStore.get(id);

    if (!doc) {
      return res.status(404).json({ success: false, error: `Document ${id} not found.` });
    }

    // Clone the doc but omit input text and raw file path for security/size
    const safeDoc = {
      ...doc,
      inputText: doc.inputText ? 'hidden' : null,
      filePath: undefined
    };

    res.json({ success: true, data: safeDoc });
  } catch (error) {
    next(error);
  }
}

module.exports = { handleDownload, listDocuments, getDocumentDetails };
