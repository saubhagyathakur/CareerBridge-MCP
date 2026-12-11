import User from "../models/User.js";

export async function getProfile(req, res) {
  try {
    const user = await User.findById(req.user._id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "Profile not found" });
    }
    res.json(user);
  } catch {
    res.status(500).json({ message: "Could not load profile" });
  }
}

export async function updateProfile(req, res) {
  try {
    const allowedFields = [
      "name",
      "phone",
      "skills",
      "education",
      "experience",
      "location",
      "bio"
    ];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const updated = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true
    }).select("-password");

    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message || "Profile update failed" });
  }
}
