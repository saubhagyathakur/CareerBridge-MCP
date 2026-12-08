import { useState } from 'react';
import {
  Check,
  Download,
  FilePlus2,
  Printer,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { ResumeDocument, RoleCompetencyMatrix } from '../types';

interface ResumeStudioViewProps {
  token: string | null;
  roles: RoleCompetencyMatrix[];
  resumes: ResumeDocument[];
  activeResume: ResumeDocument;
  onChangeActiveResume: (resume: ResumeDocument) => void;
  onResumesUpdated: (resumes: ResumeDocument[]) => void;
  onOpenAuth: () => void;
}

export function ResumeStudioView({
  token,
  roles,
  resumes,
  activeResume,
  onChangeActiveResume,
  onResumesUpdated,
  onOpenAuth,
}: ResumeStudioViewProps) {
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [enhancing, setEnhancing] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<{
    suggestedKeywords: string[];
    impactNotes: string;
  } | null>(null);
  const [error, setError] = useState('');

  function updateField<K extends keyof ResumeDocument>(key: K, value: ResumeDocument[K]) {
    onChangeActiveResume({
      ...activeResume,
      [key]: value,
      updatedAt: new Date().toISOString(),
    });
  }

  async function handleSaveResume() {
    if (!token) {
      onOpenAuth();
      return;
    }
    setError('');
    setSaving(true);
    try {
      const existsInDb = resumes.some((r) => r.id === activeResume.id);
      if (existsInDb) {
        const res = await apiRequest<{ resume: ResumeDocument }>(
          `/api/resumes/${activeResume.id}`,
          {
            method: 'PUT',
            token,
            body: activeResume,
          },
        );
        onResumesUpdated(resumes.map((r) => (r.id === res.resume.id ? res.resume : r)));
        onChangeActiveResume(res.resume);
      } else {
        const res = await apiRequest<{ resume: ResumeDocument }>('/api/resumes', {
          method: 'POST',
          token,
          body: activeResume,
        });
        onResumesUpdated([res.resume, ...resumes]);
        onChangeActiveResume(res.resume);
      }
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save resume.');
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateBlank() {
    const newDraft: ResumeDocument = {
      ...activeResume,
      id: `draft_${Date.now()}`,
      title: `Tailored Resume (${resumes.length + 1})`,
      updatedAt: new Date().toISOString(),
    };
    if (token) {
      try {
        const res = await apiRequest<{ resume: ResumeDocument }>('/api/resumes', {
          method: 'POST',
          token,
          body: newDraft,
        });
        onResumesUpdated([res.resume, ...resumes]);
        onChangeActiveResume(res.resume);
        return;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not create resume.');
      }
    }
    onChangeActiveResume(newDraft);
  }

  async function handleEnhanceWithAI() {
    setError('');
    setEnhancing(true);
    try {
      const allBullets = [
        ...activeResume.experience.flatMap((e) => e.bullets),
        ...activeResume.projects.flatMap((p) => p.bullets),
      ];
      const allSkills = [
        ...activeResume.skills.languages,
        ...activeResume.skills.frameworks,
        ...activeResume.skills.tools,
      ];

      const res = await apiRequest<{
        improvedSummary: string;
        enhancedBullets: string[];
        suggestedKeywords: string[];
        impactNotes: string;
      }>('/api/ai/resume-enhance', {
        method: 'POST',
        token,
        body: {
          targetRole: activeResume.targetRole,
          summary: activeResume.summary,
          bullets: allBullets,
          skills: allSkills,
        },
      });

      let cursor = 0;
      const nextExp = activeResume.experience.map((exp) => {
        const updatedBullets = exp.bullets.map((orig) => {
          const improved = res.enhancedBullets[cursor];
          cursor += 1;
          return improved || orig;
        });
        return { ...exp, bullets: updatedBullets };
      });
      const nextProjects = activeResume.projects.map((proj) => {
        const updatedBullets = proj.bullets.map((orig) => {
          const improved = res.enhancedBullets[cursor];
          cursor += 1;
          return improved || orig;
        });
        return { ...proj, bullets: updatedBullets };
      });

      onChangeActiveResume({
        ...activeResume,
        summary: res.improvedSummary || activeResume.summary,
        experience: nextExp,
        projects: nextProjects,
        updatedAt: new Date().toISOString(),
      });
      setAiSuggestions({
        suggestedKeywords: res.suggestedKeywords,
        impactNotes: res.impactNotes,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI resume enhancement failed.');
    } finally {
      setEnhancing(false);
    }
  }

  function handleDownloadMarkdown() {
    const lines: string[] = [
      `# ${activeResume.fullName}`,
      `${activeResume.location} | ${activeResume.email} | ${activeResume.phone} | ${activeResume.links}`,
      '',
      `## Target Role`,
      activeResume.targetRole,
      '',
      `## Summary`,
      activeResume.summary,
      '',
      `## Skills`,
      `- **Languages:** ${activeResume.skills.languages.join(', ')}`,
      `- **Frameworks:** ${activeResume.skills.frameworks.join(', ')}`,
      `- **Tools:** ${activeResume.skills.tools.join(', ')}`,
      '',
      `## Experience`,
      ...activeResume.experience.flatMap((exp) => [
        `### ${exp.role} — ${exp.organization} (${exp.duration})`,
        ...exp.bullets.map((b) => `- ${b}`),
        '',
      ]),
      `## Projects`,
      ...activeResume.projects.flatMap((p) => [
        `### ${p.name} (${p.techStack})`,
        ...p.bullets.map((b) => `- ${b}`),
        '',
      ]),
      `## Education`,
      ...activeResume.education.map(
        (ed) => `- **${ed.institution}** — ${ed.degree} (${ed.graduation}) · GPA: ${ed.gpa}`,
      ),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeResume.fullName.toLowerCase().replace(/\s+/g, '_')}_resume.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* Studio Toolbar */}
      <section className="rounded-xl bg-white border border-slate-200 px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {resumes.length > 0 && (
            <select
              aria-label="Select saved resume"
              value={activeResume.id}
              onChange={(e) => {
                const found = resumes.find((r) => r.id === e.target.value);
                if (found) onChangeActiveResume(found);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            >
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={handleCreateBlank}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            <span>Duplicate Draft</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={enhancing}
            onClick={handleEnhanceWithAI}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{enhancing ? 'Tailoring...' : 'Tailor Bullets with AI'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Markdown</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print / PDF</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handleSaveResume}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            {savedNotice ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
            <span>{saving ? 'Saving...' : savedNotice ? 'Saved' : token ? 'Save Resume' : 'Sign In to Save'}</span>
          </button>
        </div>
      </section>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-red-700">
          {error}
        </div>
      )}

      {aiSuggestions && (
        <div className="rounded-xl bg-blue-50/70 border border-blue-200 p-4 text-xs text-slate-800 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-900">AI Tailoring Applied</span>
            <button
              type="button"
              onClick={() => setAiSuggestions(null)}
              className="text-slate-500 hover:text-slate-900"
            >
              Dismiss
            </button>
          </div>
          <p className="text-slate-700">{aiSuggestions.impactNotes}</p>
          {aiSuggestions.suggestedKeywords.length > 0 && (
            <p className="text-slate-600">
              <span className="font-medium text-slate-800">Suggested ATS keywords:</span>{' '}
              {aiSuggestions.suggestedKeywords.join(' · ')}
            </p>
          )}
        </div>
      )}

      {/* Split Editor + Live Typographic Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Structured Form Editor */}
        <div className="xl:col-span-6 space-y-5">
          <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">Header &amp; Target Role</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Resume Title</label>
                <input
                  type="text"
                  value={activeResume.title}
                  onChange={(e) => updateField('title', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Target Role</label>
                <select
                  value={activeResume.targetRole}
                  onChange={(e) => updateField('targetRole', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  {roles.map((r) => (
                    <option key={r.role} value={r.role}>
                      {r.role}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
                <input
                  type="text"
                  value={activeResume.fullName}
                  onChange={(e) => updateField('fullName', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
                <input
                  type="email"
                  value={activeResume.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Phone</label>
                <input
                  type="text"
                  value={activeResume.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Location</label>
                <input
                  type="text"
                  value={activeResume.location}
                  onChange={(e) => updateField('location', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Portfolio &amp; Links</label>
              <input
                type="text"
                value={activeResume.links}
                onChange={(e) => updateField('links', e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Professional Summary
              </label>
              <textarea
                rows={3}
                value={activeResume.summary}
                onChange={(e) => updateField('summary', e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 leading-relaxed"
              />
            </div>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">Technical Skills</h3>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Languages (comma separated)
              </label>
              <input
                type="text"
                value={activeResume.skills.languages.join(', ')}
                onChange={(e) =>
                  updateField('skills', {
                    ...activeResume.skills,
                    languages: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Frameworks &amp; Libraries (comma separated)
              </label>
              <input
                type="text"
                value={activeResume.skills.frameworks.join(', ')}
                onChange={(e) =>
                  updateField('skills', {
                    ...activeResume.skills,
                    frameworks: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Tools &amp; Databases (comma separated)
              </label>
              <input
                type="text"
                value={activeResume.skills.tools.join(', ')}
                onChange={(e) =>
                  updateField('skills', {
                    ...activeResume.skills,
                    tools: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Experience &amp; Projects</h3>
              <button
                type="button"
                onClick={() =>
                  updateField('experience', [
                    ...activeResume.experience,
                    {
                      id: `exp_${Date.now()}`,
                      role: 'Software Engineering Intern',
                      organization: 'Company Name',
                      duration: 'Summer 2026',
                      location: 'Remote',
                      bullets: ['Built REST API endpoints and improved test reliability.'],
                    },
                  ])
                }
                className="text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                + Add Experience
              </button>
            </div>

            {activeResume.experience.map((exp, idx) => (
              <div key={exp.id} className="pt-4 border-t border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Experience {idx + 1}
                  </span>
                  {activeResume.experience.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        updateField(
                          'experience',
                          activeResume.experience.filter((item) => item.id !== exp.id),
                        )
                      }
                      className="text-slate-400 hover:text-red-600"
                      aria-label="Remove experience entry"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={exp.role}
                    onChange={(e) => {
                      const next = [...activeResume.experience];
                      next[idx] = { ...exp, role: e.target.value };
                      updateField('experience', next);
                    }}
                    placeholder="Role Title"
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900"
                  />
                  <input
                    type="text"
                    value={exp.organization}
                    onChange={(e) => {
                      const next = [...activeResume.experience];
                      next[idx] = { ...exp, organization: e.target.value };
                      updateField('experience', next);
                    }}
                    placeholder="Organization"
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900"
                  />
                  <input
                    type="text"
                    value={exp.duration}
                    onChange={(e) => {
                      const next = [...activeResume.experience];
                      next[idx] = { ...exp, duration: e.target.value };
                      updateField('experience', next);
                    }}
                    placeholder="Duration"
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>
                <textarea
                  rows={3}
                  value={exp.bullets.join('\n')}
                  onChange={(e) => {
                    const next = [...activeResume.experience];
                    next[idx] = {
                      ...exp,
                      bullets: e.target.value.split('\n').filter((line) => line.trim().length > 0),
                    };
                    updateField('experience', next);
                  }}
                  placeholder="One achievement bullet per line"
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900 leading-relaxed"
                />
              </div>
            ))}

            {activeResume.projects.map((proj, idx) => (
              <div key={proj.id} className="pt-4 border-t border-slate-100 space-y-2.5">
                <span className="text-xs font-semibold text-slate-700">Project {idx + 1}</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={proj.name}
                    onChange={(e) => {
                      const next = [...activeResume.projects];
                      next[idx] = { ...proj, name: e.target.value };
                      updateField('projects', next);
                    }}
                    placeholder="Project Name"
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900"
                  />
                  <input
                    type="text"
                    value={proj.techStack}
                    onChange={(e) => {
                      const next = [...activeResume.projects];
                      next[idx] = { ...proj, techStack: e.target.value };
                      updateField('projects', next);
                    }}
                    placeholder="Tech Stack"
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>
                <textarea
                  rows={3}
                  value={proj.bullets.join('\n')}
                  onChange={(e) => {
                    const next = [...activeResume.projects];
                    next[idx] = {
                      ...proj,
                      bullets: e.target.value.split('\n').filter((line) => line.trim().length > 0),
                    };
                    updateField('projects', next);
                  }}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900 leading-relaxed"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Right: Crisp Live Typographic Resume Document */}
        <div className="xl:col-span-6">
          <div
            id="resume-print-sheet"
            className="rounded-xl bg-white border border-slate-200 p-8 sm:p-10 text-slate-900"
          >
            <header className="border-b border-slate-900 pb-4">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {activeResume.fullName || 'Candidate Name'}
              </h1>
              <p className="mt-1 text-xs text-slate-600">
                {[
                  activeResume.location,
                  activeResume.email,
                  activeResume.phone,
                  activeResume.links,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </header>

            {activeResume.summary && (
              <section className="mt-5">
                <h2 className="text-xs font-bold tracking-wider uppercase text-slate-700 border-b border-slate-200 pb-1">
                  Summary
                </h2>
                <p className="mt-2 text-xs text-slate-700 leading-relaxed">
                  {activeResume.summary}
                </p>
              </section>
            )}

            <section className="mt-5">
              <h2 className="text-xs font-bold tracking-wider uppercase text-slate-700 border-b border-slate-200 pb-1">
                Technical Skills
              </h2>
              <div className="mt-2 space-y-1 text-xs text-slate-700">
                <p>
                  <span className="font-semibold text-slate-900">Languages:</span>{' '}
                  {activeResume.skills.languages.join(', ')}
                </p>
                <p>
                  <span className="font-semibold text-slate-900">Frameworks:</span>{' '}
                  {activeResume.skills.frameworks.join(', ')}
                </p>
                <p>
                  <span className="font-semibold text-slate-900">Tools &amp; Databases:</span>{' '}
                  {activeResume.skills.tools.join(', ')}
                </p>
              </div>
            </section>

            <section className="mt-5">
              <h2 className="text-xs font-bold tracking-wider uppercase text-slate-700 border-b border-slate-200 pb-1">
                Experience
              </h2>
              <div className="mt-2.5 space-y-3.5">
                {activeResume.experience.map((exp) => (
                  <div key={exp.id}>
                    <div className="flex items-baseline justify-between gap-4">
                      <p className="text-xs font-semibold text-slate-900">
                        {exp.role} · <span className="font-normal text-slate-700">{exp.organization}</span>
                      </p>
                      <span className="text-[11px] font-mono tabular-nums text-slate-500 shrink-0">
                        {exp.duration}
                      </span>
                    </div>
                    <ul className="mt-1 list-disc pl-4 space-y-1 text-xs text-slate-700 leading-relaxed">
                      {exp.bullets.map((bullet, i) => (
                        <li key={i}>{bullet}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            {activeResume.projects.length > 0 && (
              <section className="mt-5">
                <h2 className="text-xs font-bold tracking-wider uppercase text-slate-700 border-b border-slate-200 pb-1">
                  Selected Projects
                </h2>
                <div className="mt-2.5 space-y-3">
                  {activeResume.projects.map((proj) => (
                    <div key={proj.id}>
                      <div className="flex items-baseline justify-between gap-4">
                        <p className="text-xs font-semibold text-slate-900">{proj.name}</p>
                        <span className="text-[11px] text-slate-500">{proj.techStack}</span>
                      </div>
                      <ul className="mt-1 list-disc pl-4 space-y-1 text-xs text-slate-700 leading-relaxed">
                        {proj.bullets.map((bullet, i) => (
                          <li key={i}>{bullet}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {activeResume.education.length > 0 && (
              <section className="mt-5">
                <h2 className="text-xs font-bold tracking-wider uppercase text-slate-700 border-b border-slate-200 pb-1">
                  Education
                </h2>
                <div className="mt-2 space-y-1.5">
                  {activeResume.education.map((ed) => (
                    <div key={ed.id} className="text-xs text-slate-700">
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="font-semibold text-slate-900">
                          {ed.institution} — {ed.degree}
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-slate-500 shrink-0">
                          {ed.graduation}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        GPA: {ed.gpa} · Coursework: {ed.coursework}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
