import { useEffect, useState } from "react";
import { Target, CheckCircle2, AlertTriangle } from "lucide-react";
import api from "../services/api";

export default function SkillGap() {
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get("/jobs").then((res) => {
      const list = res.data.jobs || [];
      setJobs(list);
      if (list[0]?._id) {
        setSelectedJobId(list[0]._id);
      }
    });
  }, []);

  useEffect(() => {
    if (!selectedJobId) return;
    setLoading(true);
    api
      .get(`/jobs/${selectedJobId}/skill-gap`)
      .then((res) => setAnalysis(res.data))
      .finally(() => setLoading(false));
  }, [selectedJobId]);

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Skill Gap Analyzer</h1>
        <p className="text-sm text-slate-600">
          Compare your profile skills against any open job posting to plan your learning roadmap.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <label className="block text-xs font-medium text-slate-700">Select Target Job</label>
        <select
          value={selectedJobId}
          onChange={(e) => setSelectedJobId(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
        >
          {jobs.map((job) => (
            <option key={job._id} value={job._id}>
              {job.title} — {job.company}
            </option>
          ))}
        </select>

        {loading && <p className="mt-4 text-sm text-slate-500">Analyzing skills...</p>}

        {analysis && !loading && (
          <div className="mt-6 space-y-5">
            <div className="flex items-center justify-between rounded-xl bg-indigo-50 p-4">
              <div className="flex items-center gap-3">
                <Target className="h-6 w-6 text-indigo-600" />
                <div>
                  <h2 className="font-semibold text-slate-900">{analysis.jobTitle}</h2>
                  <p className="text-xs text-slate-600">{analysis.company}</p>
                </div>
              </div>
              <span className="text-2xl font-bold text-indigo-700">
                {analysis.matchPercentage}%
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" /> Skills You Have ({analysis.matchedSkills.length})
                </h3>
                <ul className="mt-2 space-y-1 text-sm text-emerald-900">
                  {analysis.matchedSkills.length ? (
                    analysis.matchedSkills.map((s) => <li key={s}>• {s}</li>)
                  ) : (
                    <li className="text-xs text-slate-500">No overlapping skills yet</li>
                  )}
                </ul>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase text-amber-800">
                  <AlertTriangle className="h-4 w-4" /> Skills to Learn ({analysis.missingSkills.length})
                </h3>
                <ul className="mt-2 space-y-1 text-sm text-amber-900">
                  {analysis.missingSkills.length ? (
                    analysis.missingSkills.map((s) => <li key={s}>• {s}</li>)
                  ) : (
                    <li className="text-xs text-emerald-700">All required skills matched!</li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
