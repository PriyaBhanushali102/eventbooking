import { AppError } from '../errors/AppError.js';

const DUPLICATE_FIELD_MESSAGES = {
  eventCode: 'Event code already exists',
  email: 'Email is already registered',
};

/**
 * Centralized Express error-handling middleware.
 */
export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message });
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({ error: messages.join('; ') || err.message });
  }

  const mongoCode = err.code || err.cause?.code;
  if (mongoCode === 11000) {
    const keyPattern = err.keyPattern || err.cause?.keyPattern || {};
    const field = Object.keys(keyPattern)[0] || 'field';
    const message = DUPLICATE_FIELD_MESSAGES[field] || `Duplicate value for ${field}`;
    return res.status(409).json({ error: message });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid resource ID format' });
  }

  return res.status(500).json({ error: 'Internal server error' });
}
