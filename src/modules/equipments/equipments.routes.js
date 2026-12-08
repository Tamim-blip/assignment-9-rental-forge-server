import { Router } from "express";
import { ObjectId } from "mongodb";

import { sendError, sendSuccess } from "../../utils/apiResponse.js";
import { equipmentCollection } from "../../config/database.js";

export const equipmentRouter = Router();

// Returns the logged-in owner's listings, newest first.
// Without an ownerId it returns every listing (used by the public pages later).
equipmentRouter.get("/", async (req, res) => {
  const { ownerId } = req.query;

  const query = ownerId ? { "owner.id": ownerId } : {};

  const equipments = await equipmentCollection
    .find(query)
    .sort({ createdAt: -1 })
    .toArray();

  return sendSuccess(res, 200, "Equipment fetched successfully", equipments);
});

// Returns one listing for its owner.
equipmentRouter.get("/:id", async (req, res) => {
  const { id } = req.params;
  const { ownerId } = req.query;

  if (!ObjectId.isValid(id)) {
    return sendError(res, 404, "Equipment not found.");
  }

  const equipment = await equipmentCollection.findOne({
    _id: new ObjectId(id),
    "owner.id": ownerId,
  });

  if (!equipment) {
    return sendError(res, 404, "Equipment not found.");
  }

  return sendSuccess(res, 200, "Equipment fetched successfully", equipment);
});

// Receives a new listing from the owner form and stores it in MongoDB.
equipmentRouter.post("/", async (req, res) => {
  const equipment = {
    ...req.body,
    // New listings always start as Pending, and the server sets the timestamp.
    status: "Pending",
    createdAt: new Date(),
  };

  const result = await equipmentCollection.insertOne(equipment);

  return sendSuccess(res, 201, "Equipment added successfully", {
    insertedId: result.insertedId.toString(),
  });
});





// Updates the detail fields of one of the owner's listings.
// The ownerId keeps owners from editing someone else's equipment.
equipmentRouter.patch("/:id", async (req, res) => {
  const { id } = req.params;

  if (!ObjectId.isValid(id)) {
    return sendError(res, 404, "Equipment not found.");
  }

  const { ownerId } = req.body ?? {};

  // With PATCH only the fields that were sent should change.
  const editableFields = [
    "name",
    "description",
    "category",
    "location",
    "price",
    "rentalType",
    "quantity",
    "condition",
    "brand",
    "model",
    "terms",
  ];

  const changes = {};

  for (const field of editableFields) {
    if (req.body?.[field] !== undefined) {
      changes[field] = req.body[field];
    }
  }

  changes.updatedAt = new Date();

  const result = await equipmentCollection.updateOne(
    { _id: new ObjectId(id), "owner.id": ownerId },
    { $set: changes }
  );

  if (result.matchedCount === 0) {
    return sendError(res, 404, "Equipment not found.");
  }

  // Read the saved document so the client can update the table without refetching.
  const updated = await equipmentCollection.findOne({
    _id: new ObjectId(id),
  });

  return sendSuccess(res, 200, "Equipment updated successfully", updated);
});





// Admin approves or rejects a listing.
// Status is kept separate from the owner edit route so owners cannot set it.
equipmentRouter.patch("/:id/status", async (req, res) => {
  const { id } = req.params;
  const { status } = req.body ?? {};

  if (!ObjectId.isValid(id)) {
    return sendError(res, 404, "Equipment not found.");
  }

  if (!["Pending", "Approved", "Rejected"].includes(status)) {
    return sendError(res, 400, "Status must be Pending, Approved or Rejected.");
  }

  const result = await equipmentCollection.updateOne(
    { _id: new ObjectId(id) },
    { $set: { status, updatedAt: new Date() } }
  );

  if (result.matchedCount === 0) {
    return sendError(res, 404, "Equipment not found.");
  }

  // Read the saved document so the table can update without refetching.
  const updated = await equipmentCollection.findOne({
    _id: new ObjectId(id),
  });

  return sendSuccess(
    res,
    200,
    `Equipment ${status.toLowerCase()} successfully`,
    updated
  );
});

// Deletes one of the owner's listings.
equipmentRouter.delete("/:id", async (req, res) => {
  const { id } = req.params;
  const { ownerId } = req.query;

  if (!ObjectId.isValid(id)) {
    return sendError(res, 404, "Equipment not found.");
  }

  const result = await equipmentCollection.deleteOne({
    _id: new ObjectId(id),
    "owner.id": ownerId,
  });

  if (result.deletedCount === 0) {
    return sendError(res, 404, "Equipment not found.");
  }

  return sendSuccess(res, 200, "Equipment deleted successfully");
});
