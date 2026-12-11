import { useEffect, useState } from "react";
import api from "../services/api";

export default function Applications() {
  const [applications, setApplications] = useState([]);
  const [error, setError] = useState("");

  async function loadApplications() {
    try {
      const res = await api.get("/applications/my");
      setApplications(res.data);
    } catch {
      setError("Could not load applications.");
    }
  }

  useEffect(() => {
    loadApplications();
  }, []);

  async function handleWithdraw(id) {
    try {
      await api.patch(`/applications/${id}/withdraw`);
      loadApplications();
    } catch {
      setError("Could not withdraw application.");
    }
  }

  return (
    <main className="page">
      <h1>My Applications</h1>
      {error && <p className="error">{error}</p>}
      {applications.length === 0 && !error && (
        <p className="muted">You have not applied to any jobs yet.</p>
      )}
      {applications.map((app) => (
        <article key={app._id} className="card">
          <div className="job-card-header">
            <div>
              <h2>{app.job?.title || "Job"}</h2>
              <p className="muted">
                {app.job?.company} • {app.job?.location || "Remote"}
              </p>
            </div>
            <span className="badge">{app.status}</span>
          </div>
          {app.resume && <p>Resume: {app.resume.title}</p>}
          {app.status !== "withdrawn" && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => handleWithdraw(app._id)}
            >
              Withdraw
            </button>
          )}
        </article>
      ))}
    </main>
  );
}
