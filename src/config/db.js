import { MongoClient } from "mongodb";

let client = null;
let db = null;
let connectPromise = null;

export async function connectDB() {
  if (db) return db;

  if (!connectPromise) {
    const uri = process.env.MONGODB_URI;

    if (!uri) {
      throw new Error("MONGODB_URI is missing in .env");
    }

    const mongoClient = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    });
    connectPromise = mongoClient
      .connect()
      .then((connectedClient) => {
        client = connectedClient;
        db = client.db("doctor-tracker");
        console.log(`MongoDB connected: ${db.databaseName}`);
        return db;
      })
      .catch((err) => {
        connectPromise = null;
        throw err;
      });
  }

  return connectPromise;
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
    connectPromise = null;
  }
}
