import { useEffect, useState } from "react";
import { Sparkles, Trash2, Plus, Printer } from "lucide-react";
import api from "../services/api";

export default function ResumeBuilder() {
  const [resumes, setResumes] = useState([]);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [projectName, setProjectName] = useState("");
  const [projectDesc, setProjectDesc] = useState("");
  const [assisting, setAssisting] = useState(false);
  const [saving, setSaving] = useState(false);

  async function loadResumes() {
    const res = await api.get("/profile/resumes");
    setResumes(res.data);
  }

  useEffect(() => {
    loadResumes();
  }, []);

  async function handleImproveSummary() {
    setAssisting(true);
    try {
      const skills = skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await api.post("/ai/resume-assist", {
        targetRole: title || "Software Developer",
        summary,
        skills
      });
      setSummary(res.data.improvedSummary);
    } finally {
      setAssisting(false);
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const skills = skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const projects = projectName.trim()
        ? [{ name: projectName.trim(), description: projectDesc.trim(), technologies: skills.slice(0, 4) }]
        : [];

      await api.post("/profile/resumes", {
        title,
        summary,
        skills,
        projects
      });
      setTitle("");
      setSummary("");
      setSkillsText("");
      setProjectName("");
      setProjectDesc("");
      await loadResumes();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    await api.delete(`/profile/resumes/${id}`);
    await loadResumes();
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">AI Resume Builder</h1>
          <p className="text-sm text-slate-600">
            Build structured, versioned resumes and polish your summary with AI.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Printer className="h-4 w-4" />
          Print / Save PDF
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleCreate} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Create New Resume</h2>
          <div>
            <label className="block text-xs font-medium text-slate-700">Resume Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Full-Stack MERN Developer"
              required
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-medium text-slate-700">Professional Summary</label>
              <button
                type="button"
                onClick={handleImproveSummary}
                disabled={assisting}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {assisting ? "Improving..." : "AI Polish"}
              </button>
            </div>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Briefly describe your strengths and projects..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Skills (comma-separated)</label>
            <input
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="React, Node.js, Express, MongoDB, TypeScript"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Featured Project</label>
              <input
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="CareerBridge MCP"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Project Highlights</label>
              <input
                value={projectDesc}
                onChange={(e) => setProjectDesc(e.target.value)}
                placeholder="Built MERN + MCP career platform"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            {saving ? "Saving..." : "Save Resume"}
          </button>
        </form>

        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">Saved Resumes ({resumes.length})</h2>
          {resumes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No resumes saved yet. Create one on the left!
            </div>
          ) : (
            resumes.map((resume) => (
              <div key={resume._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-900">{resume.title}</h3>
                    <span className="text-xs text-slate-500">Version {resume.version}</span>
                  </div>
                  <button
                    onClick={() => handleDelete(resume._id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    title="Delete resume"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                {resume.summary && <p className="mt-2 text-sm text-slate-600">{resume.summary}</p>}
                {resume.skills?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {resume.skills.map((s) => (
                      <span key={s} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                        {s}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
