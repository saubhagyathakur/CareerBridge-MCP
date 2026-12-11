import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, AlertCircle, Send } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function JobDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [job, setJob] = useState(null);
  const [resumes, setResumes] = useState([]);
  const [resumeId, setResumeId] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get(`/jobs/${id}`).then((res) => setJob(res.data));
    if (user?.role === "student") {
      api.get("/profile/resumes").then((res) => {
        setResumes(res.data);
        if (res.data[0]?._id) setResumeId(res.data[0]._id);
      });
    }
  }, [id, user?.role]);

  async function handleApply(e) {
    e.preventDefault();
    setSubmitting(true);
    setStatusMsg("");
    setErrorMsg("");
    try {
      await api.post("/applications", {
        jobId: id,
        resumeId: resumeId || undefined,
        coverLetter
      });
      setStatusMsg("Application submitted successfully!");
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Could not submit application.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!job) {
    return <p className="text-sm text-slate-500">Loading job details...</p>;
  }

  const { matchedSkills = [], missingSkills = [], matchPercentage = 0 } = job.matchAnalysis || {};

  return (
    <div className="max-w-4xl space-y-6">
      <Link to="/jobs" className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline">
        <ArrowLeft className="h-4 w-4" />
        Back to Jobs
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{job.title}</h1>
            <p className="mt-1 text-sm font-medium text-slate-600">
              {job.company} • {job.location || "Flexible"} • <span className="capitalize">{job.jobType}</span>
            </p>
          </div>
          <div className="rounded-xl bg-indigo-50 px-4 py-2 text-center">
            <div className="text-xl font-bold text-indigo-700">{matchPercentage}%</div>
            <div className="text-[11px] font-medium text-indigo-600">Skill Match</div>
          </div>
        </div>

        <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
          {job.description}
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-emerald-50 p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-800">
              <CheckCircle2 className="h-4 w-4" /> Matched Skills
            </h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {matchedSkills.length ? (
                matchedSkills.map((s) => (
                  <span key={s} className="rounded-md bg-white px-2 py-0.5 text-xs font-medium text-emerald-700">
                    {s}
                  </span>
                ))
              ) : (
                <span className="text-xs text-emerald-700">No matched skills yet</span>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-amber-50 p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-800">
              <AlertCircle className="h-4 w-4" /> Missing Skills
            </h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {missingSkills.length ? (
                missingSkills.map((s) => (
                  <span key={s} className="rounded-md bg-white px-2 py-0.5 text-xs font-medium text-amber-700">
                    {s}
                  </span>
                ))
              ) : (
                <span className="text-xs text-amber-700">You meet all listed skills!</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {user?.role === "student" && (
        <form onSubmit={handleApply} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Apply for this Role</h2>
          <div>
            <label className="block text-xs font-medium text-slate-700">Select Resume</label>
            <select
              value={resumeId}
              onChange={(e) => setResumeId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            >
              <option value="">Apply without attaching a resume</option>
              {resumes.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.title} (v{r.version})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Cover Letter (optional)</label>
            <textarea
              rows={3}
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Explain why you're a strong fit..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          {statusMsg && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">{statusMsg}</p>}
          {errorMsg && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600">{errorMsg}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {submitting ? "Submitting..." : "Submit Application"}
          </button>
        </form>
      )}
    </div>
  );
}
