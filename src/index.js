import { app } from "./app.js";
import {  connectToMongoDB } from "./config/database.js";
import { env } from "./config/env.js";

async function startServer() {
  
    // Connect before listening so the API never serves requests without a database.
    await connectToMongoDB();

    const server = app.listen(env.port, () => {
      console.log(
        `Server running at http://localhost:${env.port} (${env.nodeEnv})`
      );
    });
  }


startServer();
