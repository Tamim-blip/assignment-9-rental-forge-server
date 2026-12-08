import { sendError } from "../utils/apiResponse.js";

/**
 * Runs when no route matched the request.
 * It must be registered after all routes.
 */
export function notFound(req, res) {
  return sendError(
    res,
    404,
    `Route not found: ${req.method} ${req.originalUrl}`
  );
}
