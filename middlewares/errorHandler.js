import AppError from "../utils/appError.js";
import { ZodError } from "zod";

const globalErrorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Handle JWT errors
  if (
    err.name === "JsonWebTokenError" ||
    err.name === "TokenExpiredError" ||
    err.name === "NotBeforeError"
  ) {
    error = new AppError("Invalid or expired token. Please log in again.", 401);
  }

  // Handle Zod validation errors
  if (err instanceof ZodError) {
    const errors = err.issues.map((issue) => {
      return `${issue.path[0]}: ${issue.message}`;
    });
    const message = `Validation failed: ${errors.join(". ")}`;
    error = new AppError(message, 400);
  }

  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors).map((el) => el.message);
    const message = `Validation failed: ${errors.join(". ")}`;
    error = new AppError(message, 400);
  }

  // Handle a malformed value for a typed field (for example a bad ObjectId)
  if (err.name === "CastError") {
    const message = `Invalid value for field "${err.path}": ${err.value}.`;
    error = new AppError(message, 400);
  }

  // Handle JWT errors raised outside the auth middleware
  if (err.name === "TokenExpiredError") {
    error = new AppError("Your session has expired. Please log in again.", 401);
  }

  if (err.name === "JsonWebTokenError" || err.name === "NotBeforeError") {
    error = new AppError(
      "Invalid or malformed token. Please log in again.",
      401
    );
  }

  // Handle duplicate key errors (for example: unique fields)
  if (err.code === 11000) {
    // Extract the field name from the error
    const field = Object.keys(err.keyPattern)[0];
    const value = err.keyValue[field];
    
    let message;
    if (field === "email") {
      message = `Email already exists. Please use another email!`;
    } else if (field === "title") {
      message = `Sprint with title "${value}" already exists for this project!`;
    } else if (field === "student") {
      message = `This student already has a project!`;
    } else {
      message = `Duplicate value for field: ${field}. Please use another value.`;
    }
    
    error = new AppError(message, 409);
  }

  // default error values
  // An AppError produced above already carries its status code
  error.statusCode = error.statusCode || 500;
  error.message = error.message || "Something went wrong!";

  // Send final response
  res.status(error.statusCode).json({
    status: "error",
    message: error.message,
  });
};

export default globalErrorHandler;
