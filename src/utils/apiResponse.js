/**
 * Every successful API response uses this shape:
 * { success: true, message: "...", data: ... }
 */
export function sendSuccess(res, statusCode, message, data = null) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

/**
 * Every failed API response uses this shape:
 * { success: false, message: "...", details?: ... }
 */
export function sendError(res, statusCode, message, details = null) {
  const response = {
    success: false,
    message,
  };

  if (details) {
    response.details = details;
  }

  return res.status(statusCode).json(response);
}
