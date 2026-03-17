/**
 * Multer Upload Middleware
 * Handles text, audio, and video file uploads.
 */
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { MAX_FILE_SIZE_MB } = require('../config/env');

const UPLOAD_DIR = path.join(__dirname, '../../uploads');

// Allowed MIME types
const ALLOWED_TYPES = {
  text: ['text/plain', 'application/pdf', 'text/markdown', 'text/csv'],
  audio: ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm', 'audio/mp4', 'audio/x-m4a', 'audio/flac'],
  video: ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime', 'video/x-msvideo'],
};

const ALL_ALLOWED = [...ALLOWED_TYPES.text, ...ALLOWED_TYPES.audio, ...ALLOWED_TYPES.video];

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const name = `${uuidv4()}${ext}`;
    cb(null, name);
  },
});

const fileFilter = (req, file, cb) => {
  if (ALL_ALLOWED.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`File type ${file.mimetype} is not supported. Allowed: text, audio, video files.`), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_MB * 1024 * 1024,
  },
});

/**
 * Determine file category from MIME type
 */
function getFileCategory(mimetype) {
  if (ALLOWED_TYPES.text.includes(mimetype)) return 'text';
  if (ALLOWED_TYPES.audio.includes(mimetype)) return 'audio';
  if (ALLOWED_TYPES.video.includes(mimetype)) return 'video';
  return 'unknown';
}

module.exports = { upload, getFileCategory, ALLOWED_TYPES };
