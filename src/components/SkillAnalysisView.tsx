import { useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, Sparkles } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { SkillRadarChart } from './SkillRadarChart';
import type { RoleCompetencyMatrix, SkillAnalysisRecord } from '../types';

interface SkillAnalysisViewProps {
  token: string | null;
  targetRole: string;
  skills: string[];
  roles: RoleCompetencyMatrix[];
  analyses: SkillAnalysisRecord[];
  resumeText: string;
  onChangeTargetRole: (role: string) => void;
  onAnalysisCreated: (analysis: SkillAnalysisRecord) => void;
}

export function SkillAnalysisView({
  token,
  targetRole,
  skills,
  roles,
  analyses,
  resumeText,
  onChangeTargetRole,
  onAnalysisCreated,
}: SkillAnalysisViewProps) {
  const [jobDescription, setJobDescription] = useState('');
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string | null>(
    analyses[0]?.id ?? null,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const currentAnalysis =
    analyses.find((a) => a.id === selectedAnalysisId) ?? analyses[0] ?? null;

  async function handleRunAnalysis() {
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ analysis: SkillAnalysisRecord }>('/api/ai/skill-analysis', {
        method: 'POST',
        token,
        body: {
          targetRole,
          currentSkills: skills,
          resumeText,
          jobDescription: jobDescription.trim() || undefined,
        },
      });
      onAnalysisCreated(res.analysis);
      setSelectedAnalysisId(res.analysis.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Skill gap analysis failed.');
    } finally {
      setLoading(false);
    }
  }

  function renderStatusCell(status: 'matched' | 'developing' | 'missing') {
    if (status === 'matched') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>Matched</span>
        </span>
      );
    }
    if (status === 'developing') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
          <Clock className="h-3.5 w-3.5" />
          <span>Developing</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
        <AlertCircle className="h-3.5 w-3.5" />
        <span>Missing Gap</span>
      </span>
    );
  }

  return (
    <div className="space-y-6">
      {/* Configuration Bar */}
      <section className="rounded-xl bg-white border border-slate-200 p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Target Role Benchmark
              </label>
              <select
                value={targetRole}
                onChange={(e) => onChangeTargetRole(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                {roles.map((r) => (
                  <option key={r.role} value={r.role}>
                    {r.role}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-600">Evaluated Candidate Skills</p>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                {skills.length > 0 ? skills.join(' · ') : 'No skills configured in Overview.'}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3">
            <label className="block text-xs font-medium text-slate-600">
              Optional Target Job Description (paste to refine gap detection)
            </label>
            <textarea
              rows={3}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste an internship posting here to extract role-specific requirements..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              {analyses.length > 1 ? (
                <select
                  aria-label="Past skill analyses"
                  value={currentAnalysis?.id ?? ''}
                  onChange={(e) => setSelectedAnalysisId(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
                >
                  {analyses.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.targetRole} ({a.readinessScore}%) — {new Date(a.createdAt).toLocaleDateString()}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-xs text-slate-500">
                  Evaluated against role competencies &amp; your active resume
                </span>
              )}

              <button
                type="button"
                disabled={loading}
                onClick={handleRunAnalysis}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-4 w-4" />
                <span>{loading ? 'Analyzing Competencies...' : 'Run Skill Gap Analysis'}</span>
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}
      </section>

      {/* Results View */}
      {!currentAnalysis ? (
        <section className="rounded-xl bg-white border border-slate-200 p-10 text-center">
          <h3 className="text-base font-semibold text-slate-900">No Skill Gap Report Generated Yet</h3>
          <p className="mt-1.5 text-sm text-slate-600 max-w-lg mx-auto">
            Click &ldquo;Run Skill Gap Analysis&rdquo; above to benchmark your declared skills and
            resume against {targetRole} requirements.
          </p>
        </section>
      ) : (
        <>
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-6 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">Role Readiness Assessment</p>
                <div className="mt-2 flex items-baseline gap-3">
                  <span className="text-4xl font-bold font-mono tabular-nums text-slate-900">
                    {currentAnalysis.readinessScore}%
                  </span>
                  <span className="text-xs font-medium text-slate-600">
                    for {currentAnalysis.targetRole}
                  </span>
                </div>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                  {currentAnalysis.summary}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 grid grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-slate-500">Matched</span>
                  <p className="font-mono tabular-nums text-base font-semibold text-emerald-700">
                    {currentAnalysis.matchedSkills.length}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Developing</span>
                  <p className="font-mono tabular-nums text-base font-semibold text-amber-700">
                    {currentAnalysis.developingSkills.length}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Missing</span>
                  <p className="font-mono tabular-nums text-base font-semibold text-red-700">
                    {currentAnalysis.missingSkills.length}
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-6">
              <h3 className="text-sm font-semibold text-slate-900 mb-4">
                Competency Dimension Coverage
              </h3>
              <SkillRadarChart breakdown={currentAnalysis.breakdown} />
            </div>
          </section>

          {/* Breakdown Data Table */}
          <section className="rounded-xl bg-white border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h3 className="text-sm font-semibold text-slate-900">Competency Breakdown</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                    <th className="py-2.5 px-6">Skill</th>
                    <th className="py-2.5 px-4">Category</th>
                    <th className="py-2.5 px-4">Priority</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-6">Actionable Recommendation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {currentAnalysis.breakdown.map((item, idx) => (
                    <tr key={`${item.skill}-${idx}`} className="hover:bg-slate-50/70">
                      <td className="py-3 px-6 font-medium text-slate-900 whitespace-nowrap">
                        {item.skill}
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{item.category}</td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{item.importance}</td>
                      <td className="py-3 px-4 whitespace-nowrap">{renderStatusCell(item.status)}</td>
                      <td className="py-3 px-6 text-slate-600 leading-relaxed">
                        {item.recommendation}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 4-Week Learning Roadmap */}
          <section className="rounded-xl bg-white border border-slate-200 p-6">
            <h3 className="text-sm font-semibold text-slate-900">4-Week Gap Closure Roadmap</h3>
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {currentAnalysis.roadmap.map((step, i) => (
                <div
                  key={`${step.week}-${i}`}
                  className="rounded-lg border border-slate-200 p-4 space-y-2"
                >
                  <p className="font-mono text-xs font-semibold text-blue-600">{step.week}</p>
                  <h4 className="text-sm font-semibold text-slate-900">{step.focus}</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">{step.deliverable}</p>
                  <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                    Resource: {step.resourceHint}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
