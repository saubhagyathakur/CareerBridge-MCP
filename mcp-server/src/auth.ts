import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { User } from "./db.js";

export class AuthError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export interface AuthenticatedIdentity {
  userId: string;
  role: string;
}

export async function authenticateBearerToken(
  authorizationHeader?: string
): Promise<AuthenticatedIdentity> {
  if (!authorizationHeader?.startsWith("Bearer ")) {
    throw new AuthError("Authentication required", 401);
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AuthError("Server JWT configuration missing", 500);
  }

  const token = authorizationHeader.slice(7);
  let decoded: { id?: string };
  try {
    decoded = jwt.verify(token, secret) as { id?: string };
  } catch {
    throw new AuthError("Invalid or expired token", 401);
  }

  if (!decoded.id || !mongoose.isValidObjectId(decoded.id)) {
    throw new AuthError("Invalid identity", 401);
  }

  const user = (await User.findById(decoded.id)
    .select("role")
    .lean()) as { role?: string } | null;

  if (!user || user.role !== "student") {
    throw new AuthError("Student account required", 403);
  }

  return { userId: decoded.id, role: user.role };
}
