import { MongoClient } from "mongodb";

let client = null;
let db = null;

export async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is missing in .env");
  }

  client = new MongoClient(uri);
  await client.connect();

  db = client.db("doctor-tracker");
  console.log(`MongoDB connected: ${db.databaseName}`);

  return db;
}

export function getDB() {
  if (!db) {
    throw new Error("Database not initialized. Call connectDB() first.");
  }
  return db;
}

export function isDBConnected() {
  return Boolean(db);
}

export async function closeDB() {
  if (client) {
    await client.close();
    client = null;
    db = null;
  }
}
