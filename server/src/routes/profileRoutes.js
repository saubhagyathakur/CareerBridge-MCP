import { Router } from "express";
import { protect } from "../middleware/auth.js";
import {
  getProfile,
  updateProfile,
  getResumes,
  createResume,
  updateResume,
  deleteResume
} from "../controllers/profileController.js";

const router = Router();

router.get("/", protect, getProfile);
router.put("/", protect, updateProfile);
router.get("/resumes", protect, getResumes);
router.post("/resumes", protect, createResume);
router.put("/resumes/:id", protect, updateResume);
router.delete("/resumes/:id", protect, deleteResume);

export default router;
