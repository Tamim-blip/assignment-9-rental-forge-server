import cors from "cors";
import express from "express";

import { env } from "./config/env.js";

import { errorHandler } from "./middleware/errorHandler.js";
import { notFound } from "./middleware/notFound.js";
import { bookingsRouter } from "./modules/bookings/bookings.routes.js";
import { equipmentRouter } from "./modules/equipments/equipments.routes.js";
import { favoritesRouter } from "./modules/favorites/favorites.routes.js";
import { usersRouter } from "./modules/users/users.routes.js";


export const app = express();

// Small security default: hide the framework name from responses.
app.disable("x-powered-by");

// Allow the Next.js client to call this API.
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);

// Parse incoming JSON request bodies.
app.use(express.json());



// One router per feature module.
app.use("/api/users", usersRouter);
app.use("/api/equipment", equipmentRouter);
app.use("/api/bookings", bookingsRouter);
app.use("/api/favorites", favoritesRouter);

// These two must stay last: unmatched routes, then all errors.
app.use(notFound);
app.use(errorHandler);
