import { z } from "zod";
import Job from "../models/Job.js";
import { computeSkillGap } from "../services/careerService.js";

const jobSchema = z.object({
  title: z.string().trim().min(2).max(150),
  company: z.string().trim().min(2).max(150),
  description: z.string().trim().min(10).max(5000),
  requiredSkills: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
  location: z.string().trim().max(120).optional(),
  jobType: z.enum(["full-time", "part-time", "internship", "remote"]).default("full-time"),
  salaryMin: z.coerce.number().min(0).optional(),
  salaryMax: z.coerce.number().min(0).optional(),
  applicationDeadline: z.string().datetime().optional().or(z.string().optional())
});

export async function createJob(req, res) {
  try {
    const parsed = jobSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0]?.message || "Invalid job details" });
    }

    const data = parsed.data;
    const job = await Job.create({
      ...data,
      applicationDeadline: data.applicationDeadline ? new Date(data.applicationDeadline) : undefined,
      recruiter: req.user._id
    });

    res.status(201).json(job);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}

export async function getJobs(req, res) {
  try {
    const { search, location, jobType, page = 1 } = req.query;
    const query = { status: "open" };

    if (search) {
      query.$text = { $search: String(search) };
    }
    if (location) {
      const escaped = String(location).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.location = new RegExp(escaped, "i");
    }
    if (jobType) {
      query.jobType = jobType;
    }

    const limit = 10;
    const currentPage = Math.max(1, Number(page) || 1);

    const jobs = await Job.find(query)
      .populate("recruiter", "name")
      .sort({ createdAt: -1 })
      .skip((currentPage - 1) * limit)
      .limit(limit)
      .lean();

    const userSkills = req.user?.skills || [];
    const enrichedJobs = jobs.map((job) => ({
      ...job,
      matchAnalysis: computeSkillGap(userSkills, job.requiredSkills || [])
    }));

    const total = await Job.countDocuments(query);
    res.json({
      jobs: enrichedJobs,
      total,
      page: currentPage,
      pages: Math.ceil(total / limit)
    });
  } catch {
    res.status(500).json({ message: "Could not retrieve jobs" });
  }
}

export async function getJobById(req, res) {
  try {
    const job = await Job.findById(req.params.id).populate("recruiter", "name email").lean();
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }
    const matchAnalysis = computeSkillGap(req.user?.skills || [], job.requiredSkills || []);
    res.json({ ...job, matchAnalysis });
  } catch {
    res.status(400).json({ message: "Invalid job ID" });
  }
}

export async function getMyJobs(req, res) {
  try {
    const jobs = await Job.find({ recruiter: req.user._id }).sort({ createdAt: -1 });
    res.json(jobs);
  } catch {
    res.status(500).json({ message: "Could not retrieve recruiter jobs" });
  }
}

export async function updateJob(req, res) {
  try {
    const filter =
      req.user.role === "admin"
        ? { _id: req.params.id }
        : { _id: req.params.id, recruiter: req.user._id };

    const job = await Job.findOne(filter);
    if (!job) {
      return res.status(404).json({ message: "Job not found or access denied" });
    }

    const allowed = [
      "title",
      "company",
      "description",
      "requiredSkills",
      "location",
      "jobType",
      "salaryMin",
      "salaryMax",
      "status",
      "applicationDeadline"
    ];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        job[key] = req.body[key];
      }
    }
    await job.save();
    res.json(job);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}

export async function deleteJob(req, res) {
  const filter =
    req.user.role === "admin"
      ? { _id: req.params.id }
      : { _id: req.params.id, recruiter: req.user._id };

  const deleted = await Job.findOneAndDelete(filter);
  if (!deleted) {
    return res.status(404).json({ message: "Job not found or access denied" });
  }
  res.json({ message: "Job deleted" });
}

export async function analyzeJobSkillGap(req, res) {
  try {
    const job = await Job.findById(req.params.id).lean();
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }
    const analysis = computeSkillGap(req.user?.skills || [], job.requiredSkills || []);
    res.json({
      jobId: job._id,
      jobTitle: job.title,
      company: job.company,
      ...analysis
    });
  } catch {
    res.status(400).json({ message: "Could not analyze skill gap" });
  }
}
