import { AppError } from '../errors/AppError.js';

const DUPLICATE_MESSAGES = {
  eventCode: 'Event code already exists',
  email: 'Email is already registered',
};

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ success: false, error: err.message });
  }

  if (err.name === 'ValidationError') {
    const msg = Object.values(err.errors || {}).map((e) => e.message).join('; ');
    return res.status(400).json({ success: false, error: msg || err.message });
  }

  if ((err.code || err.cause?.code) === 11000) {
    const field = Object.keys(err.keyPattern || err.cause?.keyPattern || {})[0];
    const msg = DUPLICATE_MESSAGES[field] || `Duplicate value for ${field || 'field'}`;
    return res.status(409).json({ success: false, error: msg });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, error: 'Invalid resource ID format' });
  }

  return res.status(500).json({ success: false, error: 'Internal server error' });
}
