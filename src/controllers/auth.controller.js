import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { getUserCollection } from "../models/User.js";
import { AppError } from "../utils/AppError.js";

const COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getCookieOptions() {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    maxAge: COOKIE_MAX_AGE_MS,
    path: "/",
  };
}

function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError("JWT_SECRET is not configured on the server", 500);
  }
  return jwt.sign(
    { userId: user._id.toString(), role: user.role },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
}

function formatUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export async function login(req, res, next) {
  const { email, password } = req.body;

  const user = await getUserCollection().findOne({ email });
  if (!user) {
    return next(new AppError("Invalid email or password", 401));
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    return next(new AppError("Invalid email or password", 401));
  }

  const token = signToken(user);
  res.cookie("token", token, getCookieOptions());

  res.json({
    success: true,
    message: "Logged in successfully",
    user: formatUser(user),
  });
}

export function logout(req, res) {
  const { maxAge, ...clearOptions } = getCookieOptions();
  res.clearCookie("token", clearOptions);

  res.json({
    success: true,
    message: "Logged out successfully",
  });
}

export function getMe(req, res) {
  res.json({
    success: true,
    user: formatUser(req.user),
  });
}
