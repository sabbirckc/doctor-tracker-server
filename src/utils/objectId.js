import { ObjectId } from "mongodb";
import { AppError } from "./AppError.js";

export function toObjectId(id, label = "ID") {
  if (!ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label}: ${id}`, 400);
  }
  return new ObjectId(id);
}
