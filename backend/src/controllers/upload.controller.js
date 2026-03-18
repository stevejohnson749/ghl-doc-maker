/**
 * Upload Controller
 * Handles file uploads (text, audio, video) and direct text input.
 * Stores file metadata in an in-memory document store.
 */
const path = require('path');
const fs = require('fs');
const { getFileCategory } = require('../middleware/upload.middleware');
const transcriptionService = require('../services/transcription.service');
const { generateId } = require('../utils/helpers');
const logger = require('../utils/logger');

// In-memory document store (production: use a database)
const documentStore = new Map();

/**
 * POST /api/upload
 * Accepts either a file upload or JSON with text input.
 */
async function handleUpload(req, res, next) {
  try {
    const docId = generateId();
    const { clientName, projectName, additionalNotes, text, documentType, apiData } = req.body;

    if (!clientName || !projectName) {
      return res.status(400).json({
        success: false,
        error: 'clientName and projectName are required fields.',
      });
    }

    let inputText = text || '';
    let fileCategory = 'text';
    let originalFilename = null;
    let parsedApiData = null;

    if (typeof apiData === 'string' && apiData.trim()) {
      try {
        parsedApiData = JSON.parse(apiData);
      } catch (e) {
        return res.status(400).json({
          success: false,
          error: 'apiData must be valid JSON when provided.',
        });
      }
    } else if (apiData && typeof apiData === 'object') {
      parsedApiData = apiData;
    }

    // If a file was uploaded, process it
    if (req.file) {
      originalFilename = req.file.originalname;
      fileCategory = getFileCategory(req.file.mimetype);

      logger.info(`File uploaded: ${originalFilename} (${fileCategory})`);

      if (fileCategory === 'text') {
        // Read text file contents
        if (req.file.mimetype === 'application/pdf') {
          const pdfParse = require('pdf-parse');
          const dataBuffer = fs.readFileSync(req.file.path);
          const pdfData = await pdfParse(dataBuffer);
          inputText = pdfData.text;
        } else {
          inputText = transcriptionService.readTextFile(req.file.path);
        }
      }
      // Audio/video transcription happens in /process step
    }

    if (!inputText && fileCategory === 'text') {
      return res.status(400).json({
        success: false,
        error: 'No text content provided. Please enter text or upload a file.',
      });
    }

    // Store document metadata
    const doc = {
      id: docId,
      clientName: clientName.trim(),
      projectName: projectName.trim(),
      documentType: (typeof documentType === 'string' && documentType.trim()) ? documentType.trim() : 'pre-sales',
      additionalNotes: additionalNotes || '',
      inputText,
      fileCategory,
      originalFilename,
      filePath: req.file ? req.file.path : null,
      status: fileCategory === 'text' ? 'ready' : 'uploaded',
      createdAt: new Date().toISOString(),
      apiData: parsedApiData,
      aiContent: null,
      docxPath: null,
      pdfPath: null,
      driveLinks: null,
    };

    documentStore.set(docId, doc);

    logger.info(`Document created: ${docId} (status: ${doc.status})`);

    res.status(201).json({
      success: true,
      data: {
        documentId: docId,
        status: doc.status,
        fileCategory,
        message: doc.status === 'ready'
          ? 'Text input received. Ready for document generation.'
          : `${fileCategory} file uploaded. Call /api/process to transcribe.`,
      },
    });
  } catch (error) {
    next(error);
  }
}

// Export the store so other controllers can access it
module.exports = { handleUpload, documentStore };
