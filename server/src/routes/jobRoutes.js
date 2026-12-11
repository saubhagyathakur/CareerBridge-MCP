import { Router } from "express";
import { protect, authorize } from "../middleware/auth.js";
import {
  createJob,
  getJobs,
  getJobById,
  getRecruiterJobs,
  updateJobStatus,
  getSkillGapForJob
} from "../controllers/jobController.js";

const router = Router();
router.get("/", protect, getJobs);
router.get("/recruiter/my", protect, authorize("recruiter"), getRecruiterJobs);
router.get("/:id", protect, getJobById);
router.get("/:id/skill-gap", protect, authorize("student"), getSkillGapForJob);
router.post("/", protect, authorize("recruiter"), createJob);
router.patch("/:id/status", protect, authorize("recruiter"), updateJobStatus);

export default router;
