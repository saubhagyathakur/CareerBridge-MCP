import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { careerAssistant, interviewCoach } from "../controllers/aiController.js";

const router = Router();
router.post("/chat", protect, careerAssistant);
router.post("/interview", protect, interviewCoach);

export default router;
