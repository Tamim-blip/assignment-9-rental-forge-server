import { Router } from "express";
import { ObjectId } from "mongodb";

import { sendError, sendSuccess } from "../../utils/apiResponse.js";
import { userCollection } from "../../config/database.js";

export const usersRouter = Router();

// The role values stored by Better Auth. "customar" is intentional.
const ALLOWED_ROLES = ["customar", "owner", "admin"];

// Returns every registered user, newest first.
usersRouter.get("/", async (req, res) => {
  const users = await userCollection
    .find({})
    .project({ name: 1, email: 1, role: 1, createdAt: 1 })
    .sort({ createdAt: -1 })
    .toArray();

  return sendSuccess(res, 200, "Users fetched successfully", users);
});

// Admin action: changes one user's role.
usersRouter.patch("/:id/role", async (req, res) => {
  const { id } = req.params;
  const { role } = req.body ?? {};

  if (!ObjectId.isValid(id)) {
    return sendError(res, 404, "User not found.");
  }

  if (!ALLOWED_ROLES.includes(role)) {
    return sendError(res, 400, "Role must be customar, owner or admin.");
  }

  const result = await userCollection.updateOne(
    { _id: new ObjectId(id) },
    { $set: { role, updatedAt: new Date() } }
  );

  if (result.matchedCount === 0) {
    return sendError(res, 404, "User not found.");
  }

  // Read the saved document so the table can update without refetching.
  const updated = await userCollection.findOne(
    { _id: new ObjectId(id) },
    { projection: { name: 1, email: 1, role: 1, createdAt: 1 } }
  );

  return sendSuccess(res, 200, "User role updated successfully", updated);
});
