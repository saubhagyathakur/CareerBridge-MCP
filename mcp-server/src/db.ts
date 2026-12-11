import mongoose from "mongoose";

export async function connectDB() {
  if (mongoose.connection.readyState === 0) {
    const uri = process.env.MONGO_URI;
    if (!uri) {
      throw new Error("MONGO_URI environment variable is required");
    }
    await mongoose.connect(uri);
    console.log("CareerBridge MCP MongoDB connected");
  }
}

export const User =
  mongoose.models.CareerUser ||
  mongoose.model(
    "CareerUser",
    new mongoose.Schema({}, { strict: false, collection: "users" })
  );

export const Job =
  mongoose.models.CareerJob ||
  mongoose.model(
    "CareerJob",
    new mongoose.Schema({}, { strict: false, collection: "jobs" })
  );

export const Resume =
  mongoose.models.CareerResume ||
  mongoose.model(
    "CareerResume",
    new mongoose.Schema({}, { strict: false, collection: "resumes" })
  );

export const Application =
  mongoose.models.CareerApplication ||
  mongoose.model(
    "CareerApplication",
    new mongoose.Schema({}, { strict: false, collection: "applications" })
  );
