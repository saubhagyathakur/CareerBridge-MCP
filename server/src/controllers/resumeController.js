import Resume from "../models/Resume.js";

export async function getMyResumes(req, res) {
  try {
    const resumes = await Resume.find({ user: req.user._id }).sort({
      updatedAt: -1
    });
    res.json(resumes);
  } catch {
    res.status(500).json({ message: "Could not retrieve resumes" });
  }
}

export async function createResume(req, res) {
  try {
    const { title, summary, skills, education, experience, projects } =
      req.body;
    if (!title) {
      return res.status(400).json({ message: "Resume title is required" });
    }
    const resume = await Resume.create({
      user: req.user._id,
      title,
      summary,
      skills,
      education,
      experience,
      projects
    });
    res.status(201).json(resume);
  } catch (error) {
    res.status(400).json({ message: error.message || "Could not create resume" });
  }
}

export async function updateResume(req, res) {
  try {
    const resume = await Resume.findOne({
      _id: req.params.id,
      user: req.user._id
    });
    if (!resume) {
      return res.status(404).json({ message: "Resume not found" });
    }

    const fields = [
      "title",
      "summary",
      "skills",
      "education",
      "experience",
      "projects"
    ];
    for (const field of fields) {
      if (req.body[field] !== undefined) {
        resume[field] = req.body[field];
      }
    }
    resume.version += 1;
    await resume.save();
    res.json(resume);
  } catch (error) {
    res.status(400).json({ message: error.message || "Could not update resume" });
  }
}

export async function deleteResume(req, res) {
  try {
    const deleted = await Resume.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id
    });
    if (!deleted) {
      return res.status(404).json({ message: "Resume not found" });
    }
    res.json({ message: "Resume deleted" });
  } catch {
    res.status(500).json({ message: "Could not delete resume" });
  }
}
