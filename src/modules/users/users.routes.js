import { Router } from "express";

import { sendSuccess } from "../../utils/apiResponse.js";

export const usersRouter = Router();

// Temporary endpoint to confirm the module is mounted.
// Replace it with the real user endpoints when this module is built.
usersRouter.get("/", (req, res) => {
  return sendSuccess(res, 200, "Users module is ready", { module: "users" });
});
