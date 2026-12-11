import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { connectDB, User } from "./db.js";

export interface AuthenticatedStudent {
  id: string;
  role: string;
}

export async function authenticateMcpRequest(
  authHeader?: string
): Promise<{ user?: AuthenticatedStudent; status?: number; error?: string }> {
  if (!authHeader?.startsWith("Bearer ")) {
    return { status: 401, error: "Authentication required" };
  }

  const token = authHeader.slice(7);
  const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { id: string };

  if (!mongoose.isValidObjectId(decoded.id)) {
    return { status: 401, error: "Invalid identity" };
  }

  await connectDB();
  const user = (await User.findById(decoded.id).lean()) as
    | { _id: unknown; role?: string }
    | null;

  if (!user || user.role !== "student") {
    return { status: 403, error: "Student account required" };
  }

  return { user: { id: decoded.id, role: user.role } };
}
