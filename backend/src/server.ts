import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "./app";

const PORT = process.env.PORT || 5000;

async function start() {
  let mongo: MongoMemoryServer | null = null;
  let uri = process.env.MONGODB_URI;
  if (!uri) {
    console.log("[dev-only] MONGODB_URI is not set — falling back to mongodb-memory-server for local demo only. The submission needs a real MongoDB (local mongod or Atlas).");
    mongo = await MongoMemoryServer.create();
    uri = mongo.getUri();
  }
  await mongoose.connect(uri);
  console.log(`Connected to MongoDB (${mongo ? "in-memory dev fallback" : uri})`);
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}
start().catch((err) => {
  console.error(err);
  process.exit(1);
});
