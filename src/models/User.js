import { getDB } from "../config/db.js";

export function getUserCollection() {
  return getDB().collection("users");
}

export async function ensureUserIndexes() {
  const users = getUserCollection();
  await users.createIndex({ email: 1 }, { unique: true });
}
