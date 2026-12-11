import "dotenv/config";
import bcrypt from "bcryptjs";
import { connectDB } from "./config/db.js";
import User from "./models/User.js";
import Job from "./models/Job.js";
import Resume from "./models/Resume.js";

async function seed() {
  await connectDB();

  const passwordHash = await bcrypt.hash("CareerBridge@2026", 12);

  const student = await User.findOneAndUpdate(
    { email: "student@example.com" },
    {
      name: "Aarav Sharma",
      email: "student@example.com",
      password: passwordHash,
      role: "student",
      location: "Bengaluru, India",
      bio: "Final-year CS student passionate about MERN stack and AI integrations.",
      skills: ["React", "Node.js", "Express", "MongoDB", "JavaScript", "Tailwind CSS"],
      education: [
        {
          institution: "National Institute of Technology",
          degree: "B.Tech",
          field: "Computer Science",
          graduationYear: 2026
        }
      ]
    },
    { upsert: true, new: true }
  );

  const recruiter = await User.findOneAndUpdate(
    { email: "recruiter@example.com" },
    {
      name: "Priya Nair",
      email: "recruiter@example.com",
      password: passwordHash,
      role: "recruiter",
      location: "Hyderabad, India"
    },
    { upsert: true, new: true }
  );

  await User.findOneAndUpdate(
    { email: "admin@example.com" },
    {
      name: "CareerBridge Admin",
      email: "admin@example.com",
      password: passwordHash,
      role: "admin"
    },
    { upsert: true, new: true }
  );

  const existingJobs = await Job.countDocuments();
  if (existingJobs === 0) {
    await Job.insertMany([
      {
        title: "MERN Stack Developer Intern",
        company: "Codaptics Labs",
        description: "Build full-stack web features using React, Node.js, Express, and MongoDB alongside senior engineers.",
        requiredSkills: ["React", "Node.js", "Express", "MongoDB", "TypeScript"],
        location: "Bengaluru",
        jobType: "internship",
        salaryMin: 25000,
        salaryMax: 35000,
        recruiter: recruiter._id
      },
      {
        title: "Frontend React Engineer",
        company: "Resumind AI",
        description: "Craft responsive, accessible career dashboards and AI chat interfaces using React, Tailwind CSS, and REST APIs.",
        requiredSkills: ["React", "Tailwind CSS", "JavaScript", "TypeScript", "GraphQL"],
        location: "Remote",
        jobType: "remote",
        salaryMin: 700000,
        salaryMax: 1100000,
        recruiter: recruiter._id
      },
      {
        title: "Backend Node.js & MCP Engineer",
        company: "Autohire Systems",
        description: "Design secure REST APIs, MongoDB schemas, and Model Context Protocol (MCP) tools for AI assistants.",
        requiredSkills: ["Node.js", "Express", "MongoDB", "TypeScript", "Docker", "MCP"],
        location: "Hyderabad",
        jobType: "full-time",
        salaryMin: 900000,
        salaryMax: 1400000,
        recruiter: recruiter._id
      }
    ]);
  }

  const existingResumes = await Resume.countDocuments({ user: student._id });
  if (existingResumes === 0) {
    await Resume.create({
      user: student._id,
      title: "Full-Stack MERN Resume",
      summary: "CS undergraduate with hands-on experience building MERN web applications and REST APIs.",
      skills: ["React", "Node.js", "Express", "MongoDB", "Tailwind CSS"],
      education: [{ institution: "NIT", degree: "B.Tech CSE", year: 2026 }],
      projects: [
        {
          name: "CareerBridge MCP",
          description: "Full-stack career platform with OpenAI + MCP integration.",
          technologies: ["React", "Node.js", "MongoDB", "TypeScript"]
        }
      ]
    });
  }

  console.log("Seed complete. Demo accounts (password: CareerBridge@2026):");
  console.log("  Student:   student@example.com");
  console.log("  Recruiter: recruiter@example.com");
  console.log("  Admin:     admin@example.com");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
