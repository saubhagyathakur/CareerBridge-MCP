import mongoose from "mongoose";

export async function connectDB() {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGO_URI!);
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
