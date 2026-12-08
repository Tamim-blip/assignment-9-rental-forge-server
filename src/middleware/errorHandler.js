import { sendError } from "../utils/apiResponse.js";

/**
 * Central error handler.
 *
 * Express recognises this as an error handler because it has four parameters.
 * `next` is not used, but it must stay in the signature.
 */
export function errorHandler(error, req, res, next) {
  const statusCode = error.statusCode || error.status || 500;

  if (statusCode >= 500) {
    console.error(`${req.method} ${req.originalUrl} failed:`, error);
  } else {
    // Client mistakes (bad JSON, invalid input) do not need a full stack trace.
    console.warn(`${req.method} ${req.originalUrl} rejected: ${error.message}`);
  }

  let message = error.message;

  // body-parser sends this type when the request body is not valid JSON.
  if (error.type === "entity.parse.failed") {
    message = "Request body is not valid JSON.";
  }

  // Do not leak internal error messages to clients on server errors.
  if (statusCode === 500) {
    message = "Something went wrong on the server.";
  }

  return sendError(res, statusCode, message);
}
