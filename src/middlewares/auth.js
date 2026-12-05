import jwt from "jsonwebtoken";
import { getUserCollection } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { toObjectId } from "../utils/objectId.js";

export async function requireAuth(req, res, next) {
  let token = req.cookies?.token;

  if (!token && req.headers.authorization?.startsWith("Bearer ")) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    return next(new AppError("Authentication required. Please log in.", 401));
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return next(new AppError("JWT_SECRET is not configured on the server", 500));
  }

  const decoded = jwt.verify(token, secret);
  const user = await getUserCollection().findOne(
    { _id: toObjectId(decoded.userId, "user ID") },
    { projection: { password: 0 } }
  );

  if (!user) {
    return next(new AppError("User no longer exists", 401));
  }

  req.user = user;
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return next(new AppError("Forbidden: Admin access required", 403));
  }
  next();
}
