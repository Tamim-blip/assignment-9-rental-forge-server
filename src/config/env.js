import "dotenv/config";

/**
 * Reads an environment variable and stops the server early if it is missing.
 * Failing at startup is better than failing later with a confusing error.
 */
function readRequiredEnv(name) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 3001,
  mongoUri: readRequiredEnv("BETTER_AUTH_DB_URI"),
  databaseName: process.env.DB_NAME || "assignment-9-rent-forge",
  clientUrl: process.env.CLIENT_URL || "http://localhost:3000",
  // Better Auth lives in the Next.js app; sessions are verified there.
  authUrl:
    process.env.BETTER_AUTH_URL ||
    process.env.CLIENT_URL ||
    "http://localhost:3000",
};
