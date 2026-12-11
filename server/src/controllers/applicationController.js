import Application from "../models/Application.js";
import Job from "../models/Job.js";
import Resume from "../models/Resume.js";

const ALLOWED_STATUSES = [
  "applied",
  "reviewing",
  "shortlisted",
  "interview",
  "rejected",
  "offered",
  "withdrawn"
];

export async function applyJob(req, res) {
  try {
    const { jobId, resumeId, coverLetter } = req.body;
    const job = await Job.findOne({
      _id: jobId,
      status: "open",
      $or: [
        { applicationDeadline: null },
        { applicationDeadline: { $gte: new Date() } }
      ]
    });

    if (!job) {
      return res.status(404).json({ message: "Job unavailable or deadline passed" });
    }

    if (resumeId) {
      const ownedResume = await Resume.findOne({ _id: resumeId, user: req.user._id });
      if (!ownedResume) {
        return res.status(403).json({ message: "Selected resume does not belong to your account" });
      }
    }

    const application = await Application.create({
      user: req.user._id,
      job: job._id,
      resume: resumeId || undefined,
      coverLetter
    });

    res.status(201).json({ message: "Application submitted", application });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Already applied to this job" });
    }
    res.status(500).json({ message: "Application failed" });
  }
}

export async function getMyApplications(req, res) {
  try {
    const applications = await Application.find({ user: req.user._id })
      .populate("job")
      .populate("resume", "title")
      .sort({ createdAt: -1 });
    res.json(applications);
  } catch {
    res.status(500).json({ message: "Could not retrieve applications" });
  }
}

export async function withdrawApplication(req, res) {
  try {
    const application = await Application.findOne({
      _id: req.params.id,
      user: req.user._id
    });
    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }
    application.status = "withdrawn";
    await application.save();
    res.json({ message: "Application withdrawn", application });
  } catch {
    res.status(400).json({ message: "Could not withdraw application" });
  }
}

export async function getJobApplications(req, res) {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    if (req.user.role !== "admin" && String(job.recruiter) !== String(req.user._id)) {
      return res.status(403).json({ message: "Access denied" });
    }

    const applications = await Application.find({ job: job._id })
      .populate("user", "name email skills location")
      .populate("resume", "title summary skills")
      .sort({ createdAt: -1 });

    res.json(applications);
  } catch {
    res.status(400).json({ message: "Could not retrieve job applications" });
  }
}

export async function updateApplicationStatus(req, res) {
  try {
    const { status } = req.body;
    if (!ALLOWED_STATUSES.includes(status) || status === "withdrawn") {
      return res.status(400).json({ message: "Invalid application status" });
    }

    const application = await Application.findById(req.params.id).populate("job");
    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    if (
      req.user.role !== "admin" &&
      String(application.job?.recruiter) !== String(req.user._id)
    ) {
      return res.status(403).json({ message: "Access denied" });
    }

    application.status = status;
    await application.save();
    res.json({ message: "Status updated", application });
  } catch {
    res.status(400).json({ message: "Could not update status" });
  }
}
