import { Router } from "express";

import { sendSuccess } from "../../utils/apiResponse.js";
import { equipmentCollection } from "../../config/database.js";

export const equipmentRouter = Router();

// Temporary endpoint to confirm the module is mounted.
equipmentRouter.get("/", (req, res) => {
  return sendSuccess(res, 200, "Equipment module is ready", {
    module: "equipments",
  });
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
