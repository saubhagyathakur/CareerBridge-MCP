import { useEffect, useState } from "react";
import { Plus, Users, Trash2 } from "lucide-react";
import api from "../services/api";

export default function RecruiterDashboard() {
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState("");
  const [applicants, setApplicants] = useState([]);
  const [form, setForm] = useState({
    title: "",
    company: "",
    description: "",
    requiredSkills: "",
    location: "",
    jobType: "full-time"
  });

  async function loadMyJobs() {
    const res = await api.get("/jobs/recruiter/my");
    setJobs(res.data);
  }

  useEffect(() => {
    loadMyJobs();
  }, []);

  async function handleCreateJob(e) {
    e.preventDefault();
    await api.post("/jobs", {
      ...form,
      requiredSkills: form.requiredSkills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    });
    setForm({
      title: "",
      company: "",
      description: "",
      requiredSkills: "",
      location: "",
      jobType: "full-time"
    });
    await loadMyJobs();
  }

  async function loadApplicants(jobId) {
    setSelectedJobId(jobId);
    const res = await api.get(`/applications/job/${jobId}`);
    setApplicants(res.data);
  }

  async function updateStatus(appId, status) {
    await api.patch(`/applications/${appId}/status`, { status });
    if (selectedJobId) {
      await loadApplicants(selectedJobId);
    }
  }

  async function handleDeleteJob(jobId) {
    await api.delete(`/jobs/${jobId}`);
    if (selectedJobId === jobId) {
      setSelectedJobId("");
      setApplicants([]);
    }
    await loadMyJobs();
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Recruiter Console</h1>
        <p className="text-sm text-slate-600">
          Publish new job postings and manage candidate applications.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleCreateJob} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Post a New Job</h2>
          <input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Job Title (e.g., MERN Stack Intern)"
            required
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
              placeholder="Company Name"
              required
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="Location"
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={form.jobType}
              onChange={(e) => setForm({ ...form, jobType: e.target.value })}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            >
              <option value="full-time">Full-time</option>
              <option value="internship">Internship</option>
              <option value="remote">Remote</option>
              <option value="part-time">Part-time</option>
            </select>
            <input
              value={form.requiredSkills}
              onChange={(e) => setForm({ ...form, requiredSkills: e.target.value })}
              placeholder="Skills (React, Node.js, MongoDB)"
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Job description and responsibilities..."
            required
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Publish Job
          </button>
        </form>

        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">My Job Postings ({jobs.length})</h2>
          {jobs.map((job) => (
            <div key={job._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-slate-900">{job.title}</h3>
                  <p className="text-xs text-slate-500">
                    {job.company} • {job.jobType} • {job.location || "Flexible"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => loadApplicants(job._id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    <Users className="h-3.5 w-3.5" />
                    Applicants
                  </button>
                  <button
                    onClick={() => handleDeleteJob(job._id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {selectedJobId && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            Applicants ({applicants.length})
          </h2>
          {applicants.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">No applications received for this job yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {applicants.map((app) => (
                <div
                  key={app._id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{app.user?.name}</p>
                    <p className="text-xs text-slate-500">
                      {app.user?.email} • Skills: {(app.user?.skills || []).join(", ") || "None"}
                    </p>
                  </div>
                  <select
                    value={app.status}
                    onChange={(e) => updateStatus(app._id, e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium"
                  >
                    <option value="applied">Applied</option>
                    <option value="reviewing">Reviewing</option>
                    <option value="shortlisted">Shortlisted</option>
                    <option value="interview">Interview</option>
                    <option value="offered">Offered</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
