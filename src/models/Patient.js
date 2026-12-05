import { getDB } from "../config/db.js";

export function getPatientCollection() {
  return getDB().collection("patients");
}

export async function ensurePatientIndexes() {
  const patients = getPatientCollection();

  await Promise.all([
    patients.createIndex({ createdAt: -1 }),
    patients.createIndex({ doctorId: 1, createdAt: -1 }),
    patients.createIndex({ condition: 1, createdAt: -1 }),
    patients.createIndex({
      name: "text",
      condition: "text",
      phone: "text",
    }),
  ]);
}
