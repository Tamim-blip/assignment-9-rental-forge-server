import { Router } from "express";

import { sendSuccess } from "../../utils/apiResponse.js";

export const bookingsRouter = Router();

// Temporary endpoint to confirm the module is mounted.
// Replace it with the real booking endpoints when this module is built.
bookingsRouter.get("/", (req, res) => {
  return sendSuccess(res, 200, "Bookings module is ready", {
    module: "bookings",
  });
});
