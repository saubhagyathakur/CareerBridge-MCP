import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../services/api";

export default function JobDetails() {
  const { id } = useParams();
  const [job, setJob] = useState(null);
  const [resumes, setResumes] = useState([]);
  const [resumeId, setResumeId] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const [jobRes, resumeRes] = await Promise.all([
          api.get(`/jobs/${id}`),
          api.get("/resumes").catch(() => ({ data: [] }))
        ]);
        setJob(jobRes.data);
        setResumes(resumeRes.data || []);
      } catch {
        setStatus("Could not load job details.");
      }
    }
    load();
  }, [id]);

  async function handleApply(e) {
    e.preventDefault();
    setStatus("");
    try {
      await api.post("/applications", {
        jobId: id,
        resumeId: resumeId || undefined,
        coverLetter
      });
      setStatus("Application submitted successfully!");
    } catch (err) {
      setStatus(err.response?.data?.message || "Application failed.");
    }
  }

  if (!job) {
    return (
      <main className="page">
        <p>{status || "Loading job..."}</p>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="card">
        <div className="job-card-header">
          <div>
            <h1>{job.title}</h1>
            <p className="muted">
              {job.company} • {job.location || "Remote"}
            </p>
          </div>
          <span className="badge">{job.jobType}</span>
        </div>
        <p>
          <strong>Required Skills:</strong>{" "}
          {(job.requiredSkills || []).join(", ") || "Not specified"}
        </p>
        <p>{job.description}</p>
      </div>

      <form onSubmit={handleApply} className="card form-card">
        <h2>Apply for this role</h2>
        <select value={resumeId} onChange={(e) => setResumeId(e.target.value)}>
          <option value="">Select a saved resume (optional)</option>
          {resumes.map((r) => (
            <option key={r._id} value={r._id}>
              {r.title} (v{r.version})
            </option>
          ))}
        </select>
        <textarea
          rows={4}
          value={coverLetter}
          onChange={(e) => setCoverLetter(e.target.value)}
          placeholder="Write a brief cover letter..."
        />
        {status && <p className="muted">{status}</p>}
        <button type="submit">Submit Application</button>
      </form>
    </main>
  );
}
