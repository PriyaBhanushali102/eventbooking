import { AppError } from '../errors/AppError.js';

const isDev = process.env.NODE_ENV === 'development';

const DUPLICATE_MESSAGES = {
  eventCode: 'Event code already exists',
  email: 'Email is already registered',
};

export function notFound(req, res, _next) {
  res.status(404).json({ success: false, error: `Route ${req.method} ${req.originalUrl} not found` });
}

export function errorHandler(err, req, res, _next) {
  if (isDev) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
  }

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

  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ success: false, error: 'Invalid token' });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ success: false, error: 'Token has expired' });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, error: 'Malformed JSON in request body' });
  }

  return res.status(500).json({ success: false, error: 'Internal server error' });
}
