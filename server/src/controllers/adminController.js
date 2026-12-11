import User from "../models/User.js";
import Job from "../models/Job.js";
import Application from "../models/Application.js";
import Resume from "../models/Resume.js";

export async function getPlatformStats(req, res) {
  try {
    const [users, jobs, applications, resumes] = await Promise.all([
      User.countDocuments(),
      Job.countDocuments(),
      Application.countDocuments(),
      Resume.countDocuments()
    ]);

    const roleBreakdown = await User.aggregate([
      { $group: { _id: "$role", count: { $sum: 1 } } }
    ]);

    const statusBreakdown = await Application.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ]);

    res.json({
      counts: { users, jobs, applications, resumes },
      roleBreakdown,
      statusBreakdown
    });
  } catch {
    res.status(500).json({ message: "Could not load platform analytics" });
  }
}

export async function getAllUsers(req, res) {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 }).limit(100);
    res.json(users);
  } catch {
    res.status(500).json({ message: "Could not retrieve users" });
  }
}

export async function updateUserRole(req, res) {
  try {
    const { role } = req.body;
    if (!["student", "recruiter", "admin"].includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user);
  } catch {
    res.status(400).json({ message: "Could not update user role" });
  }
}

export async function deleteUser(req, res) {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ message: "Cannot delete your own admin account" });
    }
    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json({ message: "User deleted" });
  } catch {
    res.status(400).json({ message: "Could not delete user" });
  }
}
