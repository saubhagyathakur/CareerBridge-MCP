import mongoose from "mongoose";

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    requiredSkills: [{ type: String, trim: true }],
    location: String,
    jobType: {
      type: String,
      enum: ["full-time", "part-time", "internship", "remote"],
      default: "full-time"
    },
    salaryMin: Number,
    salaryMax: Number,
    recruiter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    status: {
      type: String,
      enum: ["open", "closed"],
      default: "open"
    },
    applicationDeadline: Date
  },
  { timestamps: true }
);

jobSchema.index({ title: "text", company: "text", description: "text" });

export default mongoose.model("Job", jobSchema);
