class HttpError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function sendError(res, status, message, details = null) {
  return res.status(status).json({ success: false, message, ...(details ? { details } : {}) });
}

module.exports = { HttpError, asyncHandler, sendError };
