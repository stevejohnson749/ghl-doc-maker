/**
 * Utility Helpers
 */
const { v4: uuidv4 } = require('uuid');

/**
 * Generate a unique document ID
 */
function generateId() {
  return uuidv4();
}

/**
 * Sleep for ms milliseconds
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Retry a function with exponential backoff
 * @param {Function} fn — async function to retry
 * @param {number} maxRetries — maximum number of retries
 * @param {number} baseDelay — base delay in ms
 */
async function retryWithBackoff(fn, maxRetries = 3, baseDelay = 1000) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (attempt === maxRetries) throw error;
      const delay = baseDelay * Math.pow(2, attempt - 1);
      console.warn(`Attempt ${attempt} failed. Retrying in ${delay}ms...`);
      await sleep(delay);
    }
  }
}

/**
 * Sanitize filename for safe file system use
 */
function sanitizeFilename(name) {
  return name
    .replace(/[^a-zA-Z0-9_\-.\s]/g, '')
    .replace(/\s+/g, '_')
    .substring(0, 200);
}

/**
 * Format bytes to human-readable string
 */
function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return parseFloat((bytes / Math.pow(1024, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Get the current date formatted for documents
 */
function getFormattedDate() {
  return new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

module.exports = {
  generateId,
  sleep,
  retryWithBackoff,
  sanitizeFilename,
  formatBytes,
  getFormattedDate,
};
