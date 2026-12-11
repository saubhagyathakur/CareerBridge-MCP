import { Router } from "express";
import { protect, authorize } from "../middleware/auth.js";
import {
  applyJob,
  getMyApplications,
  withdrawApplication,
  getJobApplications,
  updateApplicationStatus
} from "../controllers/applicationController.js";

const router = Router();

router.post("/", protect, authorize("student"), applyJob);
router.get("/my", protect, authorize("student"), getMyApplications);
router.patch("/:id/withdraw", protect, authorize("student"), withdrawApplication);
router.get("/job/:jobId", protect, authorize("recruiter", "admin"), getJobApplications);
router.patch("/:id/status", protect, authorize("recruiter", "admin"), updateApplicationStatus);

export default router;
