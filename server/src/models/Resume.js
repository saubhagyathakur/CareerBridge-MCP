import mongoose from "mongoose";

const resumeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    title: { type: String, required: true, trim: true },
    summary: String,
    skills: [String],
    education: [
      {
        institution: String,
        degree: String,
        year: Number
      }
    ],
    experience: [
      {
        company: String,
        position: String,
        description: String
      }
    ],
    projects: [
      {
        name: String,
        description: String,
        technologies: [String]
      }
    ],
    version: { type: Number, default: 1 }
  },
  { timestamps: true }
);

export default mongoose.model("Resume", resumeSchema);
