import { Router } from "express";
import { protect, authorize } from "../middleware/auth.js";
import {
  createJob,
  getJobs,
  getJobById,
  getMyJobs,
  updateJob,
  deleteJob,
  analyzeJobSkillGap
} from "../controllers/jobController.js";

const router = Router();

router.get("/", protect, getJobs);
router.get("/recruiter/my", protect, authorize("recruiter", "admin"), getMyJobs);
router.get("/:id", protect, getJobById);
router.get("/:id/skill-gap", protect, analyzeJobSkillGap);
router.post("/", protect, authorize("recruiter", "admin"), createJob);
router.put("/:id", protect, authorize("recruiter", "admin"), updateJob);
router.delete("/:id", protect, authorize("recruiter", "admin"), deleteJob);

export default router;
