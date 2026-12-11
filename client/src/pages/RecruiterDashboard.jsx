import { useEffect, useState } from "react";
import api from "../services/api";

export default function RecruiterDashboard() {
  const [jobs, setJobs] = useState([]);
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [location, setLocation] = useState("");
  const [jobType, setJobType] = useState("full-time");
  const [skillsText, setSkillsText] = useState("");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");

  async function loadMyJobs() {
    try {
      const res = await api.get("/jobs/recruiter/my");
      setJobs(res.data);
    } catch {
      setMessage("Could not load posted jobs.");
    }
  }

  useEffect(() => {
    loadMyJobs();
  }, []);

  async function handleCreateJob(e) {
    e.preventDefault();
    setMessage("");
    try {
      const requiredSkills = skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      await api.post("/jobs", {
        title,
        company,
        location,
        jobType,
        requiredSkills,
        description
      });
      setTitle("");
      setCompany("");
      setLocation("");
      setSkillsText("");
      setDescription("");
      setMessage("Job posted successfully.");
      loadMyJobs();
    } catch (err) {
      setMessage(err.response?.data?.message || "Failed to post job.");
    }
  }

  return (
    <main className="page">
      <h1>Recruiter Portal</h1>
      <form onSubmit={handleCreateJob} className="card form-card">
        <h2>Post a New Job</h2>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Job title"
          required
        />
        <input
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          placeholder="Company name"
          required
        />
        <input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Location (or Remote)"
        />
        <select value={jobType} onChange={(e) => setJobType(e.target.value)}>
          <option value="full-time">Full-time</option>
          <option value="part-time">Part-time</option>
          <option value="internship">Internship</option>
          <option value="remote">Remote</option>
        </select>
        <input
          value={skillsText}
          onChange={(e) => setSkillsText(e.target.value)}
          placeholder="Required skills (comma-separated)"
        />
        <textarea
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Job description and responsibilities"
          required
        />
        {message && <p className="muted">{message}</p>}
        <button type="submit">Publish Job</button>
      </form>

      <section className="list-section">
        <h2>Your Posted Jobs</h2>
        {jobs.map((job) => (
          <article key={job._id} className="card">
            <div className="job-card-header">
              <h3>{job.title}</h3>
              <span className="badge">{job.status}</span>
            </div>
            <p className="muted">
              {job.company} • {job.jobType}
            </p>
          </article>
        ))}
      </section>
    </main>
  );
}
