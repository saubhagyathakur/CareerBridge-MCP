import { Router } from "express";
import { protect, authorize } from "../middleware/auth.js";
import {
  getMyResumes,
  createResume,
  updateResume,
  deleteResume
} from "../controllers/resumeController.js";

const router = Router();
router.use(protect, authorize("student"));
router.get("/", getMyResumes);
router.post("/", createResume);
router.put("/:id", updateResume);
router.delete("/:id", deleteResume);

export default router;
