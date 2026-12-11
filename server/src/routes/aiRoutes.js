import { Router } from "express";
import { protect } from "../middleware/auth.js";
import {
  careerAssistant,
  improveResume,
  interviewCoach
} from "../controllers/aiController.js";

const router = Router();

router.post("/chat", protect, careerAssistant);
router.post("/resume-assist", protect, improveResume);
router.post("/interview", protect, interviewCoach);

export default router;
