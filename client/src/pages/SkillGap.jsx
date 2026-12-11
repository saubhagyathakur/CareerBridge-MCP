import { useEffect, useState } from "react";
import api from "../services/api";

export default function SkillGap() {
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadJobs() {
      try {
        const res = await api.get("/jobs");
        setJobs(res.data.jobs || []);
      } catch {
        setError("Could not load jobs.");
      }
    }
    loadJobs();
  }, []);

  async function analyze(e) {
    e.preventDefault();
    if (!selectedJobId) return;
    setError("");
    try {
      const res = await api.get(`/jobs/${selectedJobId}/skill-gap`);
      setAnalysis(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Skill gap analysis failed.");
    }
  }

  return (
    <main className="page">
      <h1>Skill Gap Analyzer</h1>
      <form onSubmit={analyze} className="card form-card">
        <select
          value={selectedJobId}
          onChange={(e) => setSelectedJobId(e.target.value)}
          required
        >
          <option value="">Select a job to compare against your profile</option>
          {jobs.map((job) => (
            <option key={job._id} value={job._id}>
              {job.title} — {job.company}
            </option>
          ))}
        </select>
        <button type="submit">Analyze Skill Gap</button>
      </form>

      {error && <p className="error">{error}</p>}
      {analysis && (
        <section className="card">
          <h2>
            {analysis.jobTitle} ({analysis.matchPercentage}% Match)
          </h2>
          <p>
            <strong>Matched Skills:</strong>{" "}
            {analysis.matchedSkills.join(", ") || "None yet"}
          </p>
          <p>
            <strong>Missing Skills:</strong>{" "}
            {analysis.missingSkills.join(", ") || "None — great match!"}
          </p>
        </section>
      )}
    </main>
  );
}
