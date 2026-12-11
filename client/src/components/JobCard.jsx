import { Link } from "react-router-dom";
import { MapPin, Building2, Clock, CheckCircle2 } from "lucide-react";

export default function JobCard({ job }) {
  const match = job.matchAnalysis?.matchPercentage;

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">{job.title}</h2>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-slate-600">
              <Building2 className="h-4 w-4 text-slate-400" />
              {job.company}
            </p>
          </div>
          {typeof match === "number" && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                match >= 70
                  ? "bg-emerald-50 text-emerald-700"
                  : match >= 40
                  ? "bg-amber-50 text-amber-700"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {match}% Match
            </span>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">
          <span className="flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" />
            {job.location || "Flexible"}
          </span>
          <span className="flex items-center gap-1 capitalize">
            <Clock className="h-3.5 w-3.5" />
            {job.jobType}
          </span>
        </div>

        <p className="mt-3 line-clamp-2 text-sm text-slate-600">{job.description}</p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {(job.requiredSkills || []).slice(0, 6).map((skill) => (
            <span
              key={skill}
              className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700"
            >
              {skill}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <span className="text-xs text-slate-500">
          {job.salaryMin ? `₹${job.salaryMin.toLocaleString()}` : "Competitive"}
          {job.salaryMax ? ` – ₹${job.salaryMax.toLocaleString()}` : ""}
        </span>
        <Link
          to={`/jobs/${job._id}`}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
        >
          View & Apply
        </Link>
      </div>
    </article>
  );
}
