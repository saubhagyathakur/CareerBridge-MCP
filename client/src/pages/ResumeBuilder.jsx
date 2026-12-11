import { useEffect, useState } from "react";
import api from "../services/api";

export default function ResumeBuilder() {
  const [resumes, setResumes] = useState([]);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [message, setMessage] = useState("");

  async function loadResumes() {
    try {
      const res = await api.get("/resumes");
      setResumes(res.data);
    } catch {
      setMessage("Could not load resumes.");
    }
  }

  useEffect(() => {
    loadResumes();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setMessage("");
    try {
      const skills = skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      await api.post("/resumes", { title, summary, skills });
      setTitle("");
      setSummary("");
      setSkillsText("");
      setMessage("Resume saved.");
      loadResumes();
    } catch (err) {
      setMessage(err.response?.data?.message || "Failed to save resume.");
    }
  }

  async function handleDelete(id) {
    try {
      await api.delete(`/resumes/${id}`);
      loadResumes();
    } catch {
      setMessage("Failed to delete resume.");
    }
  }

  return (
    <main className="page">
      <h1>Resume Builder</h1>
      <form onSubmit={handleCreate} className="card form-card">
        <h2>Create New Resume</h2>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Resume Title (e.g. Full-Stack Developer Resume)"
          required
        />
        <textarea
          rows={3}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Professional summary"
        />
        <input
          value={skillsText}
          onChange={(e) => setSkillsText(e.target.value)}
          placeholder="Skills (comma-separated)"
        />
        {message && <p className="muted">{message}</p>}
        <button type="submit">Save Resume</button>
      </form>

      <section className="list-section">
        <h2>Saved Resumes</h2>
        {resumes.map((resume) => (
          <article key={resume._id} className="card">
            <div className="job-card-header">
              <h3>
                {resume.title} <span className="badge">v{resume.version}</span>
              </h3>
              <button
                type="button"
                className="btn-danger"
                onClick={() => handleDelete(resume._id)}
              >
                Delete
              </button>
            </div>
            <p>{resume.summary}</p>
            <p className="muted">
              Skills: {(resume.skills || []).join(", ") || "None"}
            </p>
          </article>
        ))}
      </section>
    </main>
  );
}
