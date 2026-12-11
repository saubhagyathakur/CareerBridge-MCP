import { Link } from "react-router-dom";

export default function JobCard({ job }) {
  return (
    <article className="job-card">
      <div className="job-card-header">
        <div>
          <h2>{job.title}</h2>
          <p className="muted">
            {job.company} • {job.location || "Remote"}
          </p>
        </div>
        <span className="badge">{job.jobType}</span>
      </div>
      <p className="job-skills">
        Skills: {(job.requiredSkills || []).join(", ") || "Not specified"}
      </p>
      <p>{job.description}</p>
      <Link to={`/jobs/${job._id}`} className="btn-link">
        View Details & Apply →
      </Link>
    </article>
  );
}
