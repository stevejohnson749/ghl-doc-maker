/**
 * API Routes
 */
const express = require('express');
const router = express.Router();

const uploadController = require('../controllers/upload.controller');
const processController = require('../controllers/process.controller');
const generateController = require('../controllers/generate.controller');
const driveController = require('../controllers/drive.controller');
const downloadController = require('../controllers/download.controller');

const { upload } = require('../middleware/upload.middleware');
const { validateTextInput, validateProcessRequest, validateGenerateRequest } = require('../middleware/validator');

// POST /api/upload — Upload text, audio, or video input
router.post('/upload', upload.single('file'), uploadController.handleUpload);

// POST /api/process — Transcribe and structure input via AI
router.post('/process', validateProcessRequest, processController.handleProcess);

// POST /api/generate-doc — Generate DOCX + PDF documents
router.post('/generate-doc', validateGenerateRequest, generateController.handleGenerate);

// POST /api/upload-to-drive — Upload generated documents to Google Drive
router.post('/upload-to-drive', driveController.handleDriveUpload);

// GET /api/download/:id — Download generated document by ID
router.get('/download/:id', downloadController.handleDownload);

// GET /api/documents — List all generated documents
router.get('/documents', downloadController.listDocuments);

// GET /api/documents/:id — Get document details
router.get('/documents/:id', downloadController.getDocumentDetails);

module.exports = router;
