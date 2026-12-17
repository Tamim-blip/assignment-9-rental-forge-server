import { MongoClient } from "mongodb";

import { env } from "./env.js";

// One client is shared by the whole process.
const client = new MongoClient(env.mongoUri);

let database = null;

/**
 * Connects to MongoDB once and reuses the same database connection.
 * Errors are not swallowed, so startup fails loudly if the database is unreachable.
 */
export async function connectToMongoDB() {
  if (database) {
    return database;
  }

  await client.connect();

  database = client.db(env.databaseName);

  // A ping confirms the database really answers, not just that a client was created.
  await database.command({ ping: 1 });

  console.log(`MongoDB connected: ${env.databaseName}`);
  return database;
}

// The routes import these collections at module load, so connect right away.
const db = await connectToMongoDB();

export const userCollection = db.collection("user");
export const equipmentCollection = db.collection("equipments");
// Existing collection name kept as-is; renaming it would move stored data.
export const bookingCollection = db.collection("bokings");
// One document per customer + equipment pair saved as a favorite.
export const favoriteCollection = db.collection("favorites");
await favoriteCollection.createIndex(
  { userId: 1, equipmentId: 1 },
  { unique: true }
);
