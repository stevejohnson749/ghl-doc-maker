/**
 * Google Drive Configuration
 * Initializes Google Drive API client using Service Account credentials.
 */
const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');
const {
  GOOGLE_SERVICE_ACCOUNT_PATH,
  GOOGLE_SERVICE_ACCOUNT_EMAIL,
  GOOGLE_PRIVATE_KEY,
  GOOGLE_PROJECT_ID,
  GOOGLE_OAUTH_CLIENT_ID,
  GOOGLE_OAUTH_CLIENT_SECRET,
  GOOGLE_OAUTH_REDIRECT_URI,
  GOOGLE_OAUTH_REFRESH_TOKEN,
} = require('./env');

let driveClient = null;

function initializeDriveClient() {
  try {
    let auth;

    // ──────────────────────────────────────────────
    // Option 1: OAuth2 client (3-legged OAuth with refresh token)
    // ──────────────────────────────────────────────
    if (GOOGLE_OAUTH_CLIENT_ID && GOOGLE_OAUTH_CLIENT_SECRET && GOOGLE_OAUTH_REFRESH_TOKEN) {
      const oauth2Client = new google.auth.OAuth2(
        GOOGLE_OAUTH_CLIENT_ID,
        GOOGLE_OAUTH_CLIENT_SECRET,
        GOOGLE_OAUTH_REDIRECT_URI || 'urn:ietf:wg:oauth:2.0:oob'
      );

      oauth2Client.setCredentials({
        refresh_token: GOOGLE_OAUTH_REFRESH_TOKEN,
      });

      auth = oauth2Client;
      logger.info('Google Drive initialized via OAuth2 client credentials');
    }

    // ──────────────────────────────────────────────
    // Option 2: Service Account JSON file
    // (kept as a fallback if OAuth is not configured)
    // ──────────────────────────────────────────────
    if (!auth && GOOGLE_SERVICE_ACCOUNT_PATH) {
      const absPath = path.resolve(GOOGLE_SERVICE_ACCOUNT_PATH);
      if (fs.existsSync(absPath)) {
        const credentials = JSON.parse(fs.readFileSync(absPath, 'utf8'));
        auth = new google.auth.GoogleAuth({
          credentials,
          scopes: ['https://www.googleapis.com/auth/drive.file'],
        });
        logger.info('Google Drive initialized via service account JSON file');
      } else {
        logger.warn(`Service account file not found at ${absPath}`);
      }
    }

    // ──────────────────────────────────────────────
    // Option 3: Individual service account env credentials
    // ──────────────────────────────────────────────
    if (!auth && GOOGLE_SERVICE_ACCOUNT_EMAIL && GOOGLE_PRIVATE_KEY) {
      auth = new google.auth.GoogleAuth({
        credentials: {
          client_email: GOOGLE_SERVICE_ACCOUNT_EMAIL,
          private_key: GOOGLE_PRIVATE_KEY,
          project_id: GOOGLE_PROJECT_ID,
        },
        scopes: ['https://www.googleapis.com/auth/drive.file'],
      });
      logger.info('Google Drive initialized via env credentials');
    }

    if (auth) {
      console.log('auth', auth);

      driveClient = google.drive({ version: 'v3', auth });
    } else {
      logger.warn('Google Drive not configured — uploads will be skipped');
    }
  } catch (error) {
    logger.error('Failed to initialize Google Drive client:', error.message);
  }
}

// Initialize on first import
initializeDriveClient();

function getDriveClient() {
  return driveClient;
}

function isDriveConfigured() {
  return driveClient !== null;
}

module.exports = { getDriveClient, isDriveConfigured };
