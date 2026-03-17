/**
 * Drive Controller
 * Uploads generated documents to Google Drive and returns shareable links.
 */
const { documentStore } = require('./upload.controller');
const googleDriveService = require('../services/google-drive.service');
const logger = require('../utils/logger');

/**
 * POST /api/upload-to-drive
 * Upload DOCX + PDF to Google Drive.
 */
async function handleDriveUpload(req, res, next) {
  try {
    const { documentId } = req.body;
    const doc = documentStore.get(documentId);

    if (!doc) {
      return res.status(404).json({
        success: false,
        error: `Document ${documentId} not found.`,
      });
    }

    if (!doc.docxPath || !doc.pdfPath) {
      return res.status(400).json({
        success: false,
        error: 'Documents have not been generated yet. Call /api/generate-doc first.',
      });
    }

    logger.info(`Uploading documents to Google Drive for ${documentId}...`);
    doc.status = 'uploading-drive';

    try {
      const baseName = `${doc.clientName} - ${doc.projectName}`;
      const driveLinks = await googleDriveService.uploadDocuments(
        documentId,
        doc.docxPath,
        doc.pdfPath,
        baseName
      );

      doc.driveLinks = driveLinks;
      doc.status = 'complete';
      documentStore.set(documentId, doc);

      logger.info(`Drive upload complete for ${documentId}`);

      res.json({
        success: true,
        data: {
          documentId,
          status: 'complete',
          driveLinks,
          message: 'Documents uploaded to Google Drive successfully.',
        },
      });
    } catch (driveError) {
      doc.status = 'generated'; // revert to allow retry
      documentStore.set(documentId, doc);
      logger.error('Drive upload failed:', driveError.message);
      return res.status(500).json({
        success: false,
        error: `Google Drive upload failed: ${driveError.message}. You can retry this operation.`,
      });
    }
  } catch (error) {
    next(error);
  }
}

module.exports = { handleDriveUpload };
