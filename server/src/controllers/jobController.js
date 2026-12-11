import mongoose from "mongoose";
import Job from "../models/Job.js";
import { computeSkillGap } from "../services/careerService.js";

export async function createJob(req, res) {
  try {
    const {
      title,
      company,
      description,
      requiredSkills,
      location,
      jobType,
      salaryMin,
      salaryMax,
      applicationDeadline
    } = req.body;

    const job = await Job.create({
      title,
      company,
      description,
      requiredSkills,
      location,
      jobType,
      salaryMin,
      salaryMax,
      applicationDeadline,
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
      query.$text = { $search: search };
    }
    if (location) {
      query.location = new RegExp(
        String(location).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
    }
    if (jobType) {
      query.jobType = jobType;
    }

    const limit = 10;
    const pageNum = Math.max(1, Number(page) || 1);
    const jobs = await Job.find(query)
      .populate("recruiter", "name")
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limit)
      .limit(limit);

    const total = await Job.countDocuments(query);
    res.json({
      jobs,
      total,
      page: pageNum,
      pages: Math.ceil(total / limit)
    });
  } catch {
    res.status(500).json({ message: "Could not retrieve jobs" });
  }
}

export async function getJobById(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid job ID" });
    }
    const job = await Job.findById(req.params.id).populate("recruiter", "name");
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }
    res.json(job);
  } catch {
    res.status(500).json({ message: "Could not retrieve job details" });
  }
}

export async function getRecruiterJobs(req, res) {
  try {
    const jobs = await Job.find({ recruiter: req.user._id }).sort({
      createdAt: -1
    });
    res.json(jobs);
  } catch {
    res.status(500).json({ message: "Could not retrieve recruiter jobs" });
  }
}

export async function updateJobStatus(req, res) {
  try {
    const { status } = req.body;
    if (!["open", "closed"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }
    const job = await Job.findOneAndUpdate(
      { _id: req.params.id, recruiter: req.user._id },
      { status },
      { new: true }
    );
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }
    res.json(job);
  } catch {
    res.status(500).json({ message: "Could not update job status" });
  }
}

export async function getSkillGapForJob(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid job ID" });
    }
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    const gap = computeSkillGap(req.user.skills || [], job.requiredSkills || []);
    res.json({
      jobId: job._id,
      jobTitle: job.title,
      company: job.company,
      ...gap
    });
  } catch {
    res.status(500).json({ message: "Could not analyze skill gap" });
  }
}
