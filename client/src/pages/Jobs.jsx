import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import api from "../services/api";
import JobCard from "../components/JobCard";

export default function Jobs() {
  const [jobs, setJobs] = useState([]);
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("");
  const [jobType, setJobType] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadJobs() {
    setLoading(true);
    try {
      const response = await api.get("/jobs", {
        params: {
          search: search || undefined,
          location: location || undefined,
          jobType: jobType || undefined
        }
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

  function handleSearch(e) {
    e.preventDefault();
    loadJobs();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Explore Jobs & Internships</h1>
        <p className="text-sm text-slate-600">
          Discover active opportunities ranked with your personal skill match percentage.
        </p>
      </div>

      <form
        onSubmit={handleSearch}
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-4"
      >
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search title, company, or skill..."
          className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm sm:col-span-2"
        />
        <input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Location (e.g., Remote)"
          className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
        />
        <div className="flex gap-2">
          <select
            value={jobType}
            onChange={(e) => setJobType(e.target.value)}
            className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">All types</option>
            <option value="full-time">Full-time</option>
            <option value="internship">Internship</option>
            <option value="remote">Remote</option>
            <option value="part-time">Part-time</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Search className="h-4 w-4" />
            Search
          </button>
        </div>
      </form>

      {loading ? (
        <p className="text-sm text-slate-500">Loading jobs...</p>
      ) : jobs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No open jobs matched your filters.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {jobs.map((job) => (
            <JobCard key={job._id} job={job} />
          ))}
        </div>
      )}
    </div>
  );
}
