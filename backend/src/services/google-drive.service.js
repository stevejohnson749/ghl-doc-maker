/**
 * Google Drive Service
 * Uploads DOCX/PDF files to Google Drive and generates shareable links.
 * Includes retry mechanism for failed uploads.
 */
const fs = require('fs');
const path = require('path');
const { getDriveClient, isDriveConfigured } = require('../config/google-drive');
const { GOOGLE_DRIVE_FOLDER_ID } = require('../config/env');
const { retryWithBackoff } = require('../utils/helpers');
const logger = require('../utils/logger');

class GoogleDriveService {
  /**
   * Upload a file to Google Drive
   * @param {string} filePath — path to the file
   * @param {string} fileName — name for the file in Drive
   * @param {string} mimeType — MIME type of the file
   * @returns {Promise<{fileId: string, webViewLink: string, webContentLink: string}>}
   */
  async uploadFile(filePath, fileName, mimeType) {
    if (!isDriveConfigured()) {
      logger.warn('Google Drive not configured — skipping upload');
      return null;
    }

    const drive = getDriveClient();

    return retryWithBackoff(async () => {
      logger.info(`Uploading to Google Drive: ${fileName}`);

      const fileMetadata = {
        name: fileName,
        ...(GOOGLE_DRIVE_FOLDER_ID && { parents: [GOOGLE_DRIVE_FOLDER_ID] }),
      };

      const media = {
        mimeType,
        body: fs.createReadStream(filePath),
      };

      const response = await drive.files.create({
        requestBody: fileMetadata,
        media,
        fields: 'id, name, webViewLink, webContentLink, size',
      });

      const fileId = response.data.id;

      // Set file permissions — anyone with the link can view
      await drive.permissions.create({
        fileId,
        requestBody: {
          role: 'reader',
          type: 'anyone',
        },
      });

      // Fetch the updated file to get shareable links
      const updatedFile = await drive.files.get({
        fileId,
        fields: 'id, name, webViewLink, webContentLink',
      });

      logger.info(`Uploaded to Drive: ${updatedFile.data.name} (${fileId})`);

      return {
        fileId: updatedFile.data.id,
        fileName: updatedFile.data.name,
        webViewLink: updatedFile.data.webViewLink,
        webContentLink: updatedFile.data.webContentLink,
      };
    }, 3, 2000);
  }

  /**
   * Upload both DOCX and PDF versions to Google Drive
   * @param {string} docId — document identifier
   * @param {string} docxPath — path to DOCX file
   * @param {string} pdfPath — path to PDF file
   * @param {string} baseName — base name for files
   * @returns {Promise<{docx: Object, pdf: Object}>}
   */
  async uploadDocuments(docId, docxPath, pdfPath, baseName) {
    const safeBase = baseName.replace(/[^a-zA-Z0-9_\- ]/g, '').trim() || docId;

    const [docxResult, pdfResult] = await Promise.all([
      this.uploadFile(
        docxPath,
        `${safeBase}.docx`,
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ),
      this.uploadFile(
        pdfPath,
        `${safeBase}.pdf`,
        'application/pdf'
      ),
    ]);

    return { docx: docxResult, pdf: pdfResult };
  }
}

module.exports = new GoogleDriveService();
