import AppError from "../utils/AppError.js";

const errorHandler = (err, req, res, next) => {
  console.log("ERROR =>", err);

  let statusCode = err.statusCode || 500;
  let message = err.message || "Server Error";

  // Invalid MongoDB ObjectId
  if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid ID format";
  }

  // Invalid JWT
  if (err.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid token. Please log in again.";
  }

  // Expired JWT
  if (err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Token expired. Please log in again.";
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
};

export default errorHandler;
