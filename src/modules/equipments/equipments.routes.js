import { Router } from "express";
import { ObjectId } from "mongodb";

import { sendError, sendSuccess } from "../../utils/apiResponse.js";
import { equipmentCollection } from "../../config/database.js";

export const equipmentRouter = Router();

// Turns user input into a safe literal pattern, so characters like "(" or "."
// are treated as text instead of changing the regular expression.
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Public marketplace list: only approved equipment, with server-side
// search, filters, and sorting. The client sends these values as query params.
equipmentRouter.get("/public", async (req, res) => {
  const { search, category, rentalType, priceRange, availability, sort } =
    req.query;

  // Pending and rejected listings must never appear on the public site.
  const query = { status: "Approved" };

  // One search box matches either the equipment name or its location.
  if (search) {
    const pattern = {
      $regex: escapeRegex(String(search)),
      $options: "i",
    };

    query.$or = [{ name: pattern }, { location: pattern }];
  }

  if (category) {
    // Categories come from a fixed list, so match the whole value.
    query.category = {
      $regex: `^${escapeRegex(String(category))}$`,
      $options: "i",
    };
  }

  if (["Daily", "Weekly", "Monthly"].includes(rentalType)) {
    query.rentalType = rentalType;
  }

  if (priceRange === "under-1000") {
    query.price = { $lt: 1000 };
  }

  if (priceRange === "1000-5000") {
    query.price = { $gte: 1000, $lte: 5000 };
  }

  if (priceRange === "over-5000") {
    query.price = { $gt: 5000 };
  }

  if (availability === "available") {
    query.quantity = { $gt: 0 };
  }

  if (availability === "unavailable") {
    query.quantity = { $lte: 0 };
  }

  // Only the three supported sort values are allowed.
  let selectedSort = { createdAt: -1 };

  if (sort === "price-asc") {
    selectedSort = { price: 1 };
  }

  if (sort === "price-desc") {
    selectedSort = { price: -1 };
  }

  const equipments = await equipmentCollection
    .find(query)
    .sort(selectedSort)
    .toArray();

  return sendSuccess(res, 200, "Equipment fetched successfully", equipments);
});

// Public details page: one approved listing, opened by a signed-in user.
// Pending and rejected listings must stay hidden, so the status is part of
// the query instead of being checked after the document is read.
equipmentRouter.get("/public/:id", async (req, res) => {
  const { id } = req.params;

  if (!ObjectId.isValid(id)) {
    return sendError(res, 404, "Equipment not found.");
  }

  const equipment = await equipmentCollection.findOne({
    _id: new ObjectId(id),
    status: "Approved",
  });

  if (!equipment) {
    return sendError(res, 404, "Equipment not found.");
  }

  return sendSuccess(res, 200, "Equipment fetched successfully", equipment);
});

// Returns the logged-in owner's listings, newest first.
// Without an ownerId it returns every listing (used by the admin dashboard).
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
