/**
 * Request Validation Middleware
 */

function validateTextInput(req, res, next) {
  const { text, clientName, projectName } = req.body;

  if (!text && !req.file) {
    return res.status(400).json({
      success: false,
      error: 'Either text input or a file upload is required.',
    });
  }

  if (!clientName || clientName.trim().length < 2) {
    return res.status(400).json({
      success: false,
      error: 'Client name is required and must be at least 2 characters.',
    });
  }

  if (!projectName || projectName.trim().length < 2) {
    return res.status(400).json({
      success: false,
      error: 'Project name is required and must be at least 2 characters.',
    });
  }

  next();
}

function validateProcessRequest(req, res, next) {
  const { documentId } = req.body;

  if (!documentId) {
    return res.status(400).json({
      success: false,
      error: 'Document ID is required.',
    });
  }

  next();
}

function validateGenerateRequest(req, res, next) {
  const { documentId } = req.body;

  if (!documentId) {
    return res.status(400).json({
      success: false,
      error: 'Document ID is required for document generation.',
    });
  }

  next();
}

module.exports = { validateTextInput, validateProcessRequest, validateGenerateRequest };
