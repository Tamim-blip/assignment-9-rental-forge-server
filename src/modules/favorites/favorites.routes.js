import { Router } from "express";
import { ObjectId } from "mongodb";

import { sendError, sendSuccess } from "../../utils/apiResponse.js";
import { verifySession } from "../../middleware/verifySession.js";
import {
  equipmentCollection,
  favoriteCollection,
} from "../../config/database.js";

export const favoritesRouter = Router();

// Lists the signed-in user's saved equipment.
// Only approved listings are returned, so a removed listing disappears too.
favoritesRouter.get("/", verifySession, async (req, res) => {
  const userId = req.user.id;

  const favorites = await favoriteCollection
    .find({ userId: String(userId) })
    .toArray();

  if (favorites.length === 0) {
    return sendSuccess(res, 200, "Favorites fetched successfully", []);
  }

  // The saved ids are used directly to find the matching approved equipment.
  const equipmentIds = favorites.map((favorite) => favorite.equipmentId);

  const equipments = await equipmentCollection
    .find({ _id: { $in: equipmentIds }, status: "Approved" })
    .toArray();

  return sendSuccess(res, 200, "Favorites fetched successfully", equipments);
});

// Saves one approved equipment item to the signed-in user's favorites.
favoritesRouter.post("/", verifySession, async (req, res) => {
  const userId = req.user.id;
  const { equipmentId } = req.body ?? {};

  if (!equipmentId) {
    return sendError(res, 400, "equipmentId is required.");
  }

  if (!ObjectId.isValid(equipmentId)) {
    return sendError(res, 404, "Equipment not found.");
  }

  const equipment = await equipmentCollection.findOne({
    _id: new ObjectId(equipmentId),
    status: "Approved",
  });

  if (!equipment) {
    return sendError(res, 404, "Equipment not found.");
  }

  const existing = await favoriteCollection.findOne({
    userId: String(userId),
    equipmentId: new ObjectId(equipmentId),
  });

  if (existing) {
    return sendError(res, 409, "This equipment is already in your favorites.");
  }

  await favoriteCollection.insertOne({
    userId: String(userId),
    equipmentId: new ObjectId(equipmentId),
    createdAt: new Date(),
  });

  return sendSuccess(res, 201, "Equipment added to favorites");
});

// Removes one equipment item from the signed-in user's favorites.
favoritesRouter.delete("/:equipmentId", verifySession, async (req, res) => {
  const { equipmentId } = req.params;
  const userId = req.user.id;

  if (!ObjectId.isValid(equipmentId)) {
    return sendError(res, 404, "Equipment not found.");
  }

  const result = await favoriteCollection.deleteOne({
    userId: String(userId),
    equipmentId: new ObjectId(equipmentId),
  });

  if (result.deletedCount === 0) {
    return sendError(res, 404, "Favorite not found.");
  }

  return sendSuccess(res, 200, "Equipment removed from favorites");
});
