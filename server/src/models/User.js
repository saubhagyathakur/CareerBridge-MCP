import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["student", "recruiter", "admin"],
      default: "student"
    },
    phone: String,
    skills: [{ type: String, trim: true }],
    education: [
      {
        institution: String,
        degree: String,
        field: String,
        graduationYear: Number
      }
    ],
    experience: [
      {
        company: String,
        position: String,
        description: String,
        years: Number
      }
    ],
    location: String,
    bio: { type: String, maxlength: 1500 }
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
