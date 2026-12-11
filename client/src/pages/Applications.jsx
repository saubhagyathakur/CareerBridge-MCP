import { useEffect, useState } from "react";
import api from "../services/api";

const statusColors = {
  applied: "bg-slate-100 text-slate-700",
  reviewing: "bg-blue-50 text-blue-700",
  shortlisted: "bg-indigo-50 text-indigo-700",
  interview: "bg-violet-50 text-violet-700",
  offered: "bg-emerald-50 text-emerald-700",
  rejected: "bg-red-50 text-red-700",
  withdrawn: "bg-amber-50 text-amber-700"
};

export default function Applications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  async function loadApplications() {
    setLoading(true);
    try {
      const res = await api.get("/applications/my");
      setApplications(res.data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadApplications();
  }, []);

  async function handleWithdraw(id) {
    await api.patch(`/applications/${id}/withdraw`);
    await loadApplications();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Applications</h1>
        <p className="text-sm text-slate-600">Track the real-time status of every role you applied to.</p>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Loading applications...</p>
      ) : applications.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          You haven&apos;t applied to any jobs yet.
        </div>
      ) : (
        <div className="space-y-3">
          {applications.map((app) => (
            <div
              key={app._id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <h2 className="font-semibold text-slate-900">{app.job?.title || "Job Role"}</h2>
                <p className="text-xs text-slate-500">
                  {app.job?.company} • {app.job?.location || "Flexible"}
                  {app.resume?.title ? ` • Resume: ${app.resume.title}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                    statusColors[app.status] || "bg-slate-100 text-slate-700"
                  }`}
                >
                  {app.status}
                </span>
                {app.status !== "withdrawn" && app.status !== "rejected" && (
                  <button
                    onClick={() => handleWithdraw(app._id)}
                    className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                  >
                    Withdraw
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
