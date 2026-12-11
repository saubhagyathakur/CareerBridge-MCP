import { useEffect, useState } from "react";
import api from "../services/api";
import JobCard from "../components/JobCard";

export default function Jobs() {
  const [jobs, setJobs] = useState([]);
  const [search, setSearch] = useState("");
  const [jobType, setJobType] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadJobs(e) {
    if (e) e.preventDefault();
    setLoading(true);
    try {
      const response = await api.get("/jobs", {
        params: { search: search || undefined, jobType: jobType || undefined }
      });
      setJobs(response.data.jobs || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadJobs();
  }, []);

  return (
    <main className="page">
      <h1>Explore Jobs</h1>
      <form onSubmit={loadJobs} className="search-bar">
        <input
          value={search}
          placeholder="Search jobs, companies, or skills"
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={jobType} onChange={(e) => setJobType(e.target.value)}>
          <option value="">All Types</option>
          <option value="full-time">Full-time</option>
          <option value="part-time">Part-time</option>
          <option value="internship">Internship</option>
          <option value="remote">Remote</option>
        </select>
        <button type="submit">Search</button>
      </form>
      {loading && <p>Loading jobs...</p>}
      {!loading && jobs.length === 0 && (
        <p className="muted">No matching jobs found.</p>
      )}
      {jobs.map((job) => (
        <JobCard key={job._id} job={job} />
      ))}
    </main>
  );
}
