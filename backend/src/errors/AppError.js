/**
 * Simple HTTP error with statusCode for centralized error handling.
 */
export class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
  }
}
