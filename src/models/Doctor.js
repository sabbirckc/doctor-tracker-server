import { getDB } from "../config/db.js";

export function getDoctorCollection() {
  return getDB().collection("doctors");
}

export async function ensureDoctorIndexes() {
  const doctors = getDoctorCollection();

  await Promise.all([
    doctors.createIndex({ email: 1 }, { unique: true }),
    doctors.createIndex({ createdAt: -1 }),
    doctors.createIndex({ specialization: 1, createdAt: -1 }),
    doctors.createIndex({ hospital: 1, createdAt: -1 }),
    doctors.createIndex({
      name: "text",
      specialization: "text",
      hospital: "text",
      email: "text",
    }),
  ]);
}
