/**
 * Process Controller
 * Handles transcription of audio/video and AI content generation.
 * Orchestrates: Transcription → AI Generation pipeline.
 */
const { documentStore } = require('./upload.controller');
const transcriptionService = require('../services/transcription.service');
const aiService = require('../services/ai.service');
const logger = require('../utils/logger');

/**
 * POST /api/process
 * Transcribe audio/video (if needed) and generate AI document content.
 */
async function handleProcess(req, res, next) {
  try {
    const { documentId } = req.body;
    const doc = documentStore.get(documentId);

    if (!doc) {
      return res.status(404).json({
        success: false,
        error: `Document ${documentId} not found.`,
      });
    }

    // Step 1: Transcribe audio/video if needed
    if (doc.status === 'uploaded' && doc.fileCategory !== 'text') {
      logger.info(`Transcribing ${doc.fileCategory} for document ${documentId}...`);
      doc.status = 'transcribing';

      try {
        if (doc.fileCategory === 'audio') {
          doc.inputText = await transcriptionService.transcribeAudio(doc.filePath);
        } else if (doc.fileCategory === 'video') {
          doc.inputText = await transcriptionService.transcribeVideo(doc.filePath);
        }

        logger.info(`Transcription complete: ${doc.inputText.length} characters`);
        doc.status = 'ready';
      } catch (transcriptionError) {
        doc.status = 'error';
        logger.error('Transcription failed:', transcriptionError.message);
        return res.status(500).json({
          success: false,
          error: `Transcription failed: ${transcriptionError.message}`,
        });
      }
    }

    // Step 2: Generate AI document content
    if (doc.status === 'ready' || doc.status === 'uploaded') {
      logger.info(`Generating AI content for document ${documentId}...`);
      doc.status = 'generating';

      try {
        doc.aiContent = await aiService.generateDocument({
          clientInput: doc.inputText,
          clientName: doc.clientName,
          projectName: doc.projectName,
          additionalNotes: doc.additionalNotes,
          documentType: doc.documentType,
          apiData: doc.apiData,
        });

        doc.status = 'processed';
        logger.info(`AI content generated for document ${documentId}`);
      } catch (aiError) {
        doc.status = 'error';
        logger.error('AI generation failed:', aiError.message);
        const statusCode = aiError.code === 'VALIDATION_ERROR' ? 400 : 500;
        return res.status(statusCode).json({
          success: false,
          error: `AI document generation failed: ${aiError.message}`,
        });
      }
    }

    documentStore.set(documentId, doc);

    res.json({
      success: true,
      data: {
        documentId,
        status: doc.status,
        content: doc.aiContent,
        message: 'Document content generated. Call /api/generate-doc to create DOCX and PDF.',
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { handleProcess };
