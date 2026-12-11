import { z } from "zod";
import User from "../models/User.js";
import Resume from "../models/Resume.js";

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(30).optional(),
  location: z.string().trim().max(120).optional(),
  bio: z.string().trim().max(1500).optional(),
  skills: z.array(z.string().trim().min(1).max(60)).max(50).optional(),
  education: z
    .array(
      z.object({
        institution: z.string().trim().max(150),
        degree: z.string().trim().max(150),
        field: z.string().trim().max(150).optional(),
        graduationYear: z.coerce.number().int().min(1950).max(2040).optional()
      })
    )
    .max(20)
    .optional(),
  experience: z
    .array(
      z.object({
        company: z.string().trim().max(150),
        position: z.string().trim().max(150),
        description: z.string().trim().max(1000).optional(),
        years: z.coerce.number().min(0).max(60).optional()
      })
    )
    .max(20)
    .optional()
});

const resumeSchema = z.object({
  title: z.string().trim().min(2, "Resume title is required").max(120),
  summary: z.string().trim().max(2000).optional(),
  skills: z.array(z.string().trim().min(1).max(60)).max(50).optional(),
  education: z
    .array(
      z.object({
        institution: z.string().trim().max(150),
        degree: z.string().trim().max(150),
        year: z.coerce.number().int().min(1950).max(2040).optional()
      })
    )
    .max(20)
    .optional(),
  experience: z
    .array(
      z.object({
        company: z.string().trim().max(150),
        position: z.string().trim().max(150),
        description: z.string().trim().max(1500).optional()
      })
    )
    .max(20)
    .optional(),
  projects: z
    .array(
      z.object({
        name: z.string().trim().max(150),
        description: z.string().trim().max(1500).optional(),
        technologies: z.array(z.string().trim().max(60)).max(20).optional()
      })
    )
    .max(20)
    .optional()
});

export async function getProfile(req, res) {
  const user = await User.findById(req.user._id).select("-password");
  res.json(user);
}

export async function updateProfile(req, res) {
  try {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0]?.message || "Invalid profile data" });
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $set: parsed.data },
      { new: true, runValidators: true }
    ).select("-password");

    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}

export async function getResumes(req, res) {
  const resumes = await Resume.find({ user: req.user._id }).sort({ updatedAt: -1 });
  res.json(resumes);
}

export async function createResume(req, res) {
  try {
    const parsed = resumeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0]?.message || "Invalid resume data" });
    }

    const resume = await Resume.create({
      ...parsed.data,
      user: req.user._id
    });
    res.status(201).json(resume);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}

export async function updateResume(req, res) {
  try {
    const parsed = resumeSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0]?.message || "Invalid resume data" });
    }

    const existing = await Resume.findOne({ _id: req.params.id, user: req.user._id });
    if (!existing) {
      return res.status(404).json({ message: "Resume not found" });
    }

    Object.assign(existing, parsed.data);
    existing.version = (existing.version || 1) + 1;
    await existing.save();

    res.json(existing);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}

export async function deleteResume(req, res) {
  const deleted = await Resume.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!deleted) {
    return res.status(404).json({ message: "Resume not found" });
  }
  res.json({ message: "Resume deleted" });
}
