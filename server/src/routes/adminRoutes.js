import { Router } from "express";
import { protect, authorize } from "../middleware/auth.js";
import {
  getPlatformStats,
  getAllUsers,
  updateUserRole,
  deleteUser
} from "../controllers/adminController.js";

const router = Router();

router.use(protect, authorize("admin"));
router.get("/stats", getPlatformStats);
router.get("/users", getAllUsers);
router.patch("/users/:id/role", updateUserRole);
router.delete("/users/:id", deleteUser);

export default router;
