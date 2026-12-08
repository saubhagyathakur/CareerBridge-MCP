import { useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Compass,
  Cpu,
  FileText,
  Plus,
  Target,
  X,
} from 'lucide-react';
import { UserAvatar } from './UserAvatar';
import type {
  InternshipListing,
  PublicUser,
  ResumeDocument,
  RoleCompetencyMatrix,
  SkillAnalysisRecord,
  TrackedInternship,
  WorkspaceTab,
} from '../types';

interface OverviewViewProps {
  user: PublicUser | null;
  targetRole: string;
  skills: string[];
  roles: RoleCompetencyMatrix[];
  resumes: ResumeDocument[];
  analyses: SkillAnalysisRecord[];
  internships: InternshipListing[];
  tracked: TrackedInternship[];
  storageMode: string;
  onChangeTargetRole: (role: string) => void;
  onUpdateSkills: (skills: string[]) => void;
  onNavigate: (tab: WorkspaceTab) => void;
  onOpenAuth: () => void;
}

export function OverviewView({
  user,
  targetRole,
  skills,
  roles,
  resumes,
  analyses,
  internships,
  tracked,
  storageMode,
  onChangeTargetRole,
  onUpdateSkills,
  onNavigate,
  onOpenAuth,
}: OverviewViewProps) {
  const [skillInput, setSkillInput] = useState('');

  const latestAnalysis = analyses[0] ?? null;
  const currentMatrix = roles.find((r) => r.role === targetRole) ?? roles[0];

  function handleAddSkill() {
    const cleaned = skillInput.trim();
    if (!cleaned) return;
    if (!skills.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
      onUpdateSkills([...skills, cleaned]);
    }
    setSkillInput('');
  }

  function handleRemoveSkill(skillToRemove: string) {
    onUpdateSkills(skills.filter((s) => s !== skillToRemove));
  }

  const quickModules: Array<{
    tab: WorkspaceTab;
    title: string;
    subtitle: string;
    cta: string;
    icon: typeof Compass;
  }> = [
    {
      tab: 'guidance',
      title: 'AI Career Guidance',
      subtitle: 'Ask a mentorship strategist grounded in live MCP career tools.',
      cta: 'Open Strategist',
      icon: Compass,
    },
    {
      tab: 'resume',
      title: 'Resume Studio',
      subtitle: 'Draft structured resumes, tailor bullets with AI, and export PDF.',
      cta: 'Open Resume Studio',
      icon: FileText,
    },
    {
      tab: 'skills',
      title: 'Skill Gap Analysis',
      subtitle: 'Benchmark your stack against target roles with a 4-week plan.',
      cta: 'Run Analysis',
      icon: Target,
    },
    {
      tab: 'internships',
      title: 'Internship Matcher',
      subtitle: 'Score open technical internships and track application status.',
      cta: 'Browse Internships',
      icon: Briefcase,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Candidate Context & Target Role Bar */}
      <section className="rounded-xl bg-white border border-slate-200 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <UserAvatar
              src="/src/assets/images/avatar_candidate_profile_1796722506468.jpg"
              alt={user?.name ?? 'Candidate profile portrait'}
              sizeClass="h-14 w-14"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold text-slate-900">
                  {user ? `Welcome back, ${user.name}` : 'CareerBridge Workspace'}
                </h1>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {user
                  ? `${user.university || 'University Candidate'} · Class of ${user.graduationYear || '2027'} · Persistence: ${storageMode === 'mongodb' ? 'MongoDB Atlas/Cluster' : 'Embedded Document Store'}`
                  : 'Explore all AI & MCP workflows immediately, or sign in with JWT to persist your profile.'}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="min-w-[260px]">
              <label
                htmlFor="overview-target-role"
                className="block text-[11px] font-medium text-slate-500 mb-1"
              >
                Target Internship Role
              </label>
              <select
                id="overview-target-role"
                value={targetRole}
                onChange={(e) => onChangeTargetRole(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                {roles.map((r) => (
                  <option key={r.role} value={r.role}>
                    {r.role}
                  </option>
                ))}
              </select>
            </div>
            {!user && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="self-end rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
              >
                Sign In to Save
              </button>
            )}
          </div>
        </div>

        {/* Summary Metrics Strip */}
        <div className="mt-6 pt-6 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-xs text-slate-500">Latest Readiness</p>
            <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {latestAnalysis ? `${latestAnalysis.readinessScore}%` : 'Not Run'}
            </p>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {latestAnalysis ? latestAnalysis.targetRole : 'Run Skill Analysis to score'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Saved Resumes</p>
            <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {resumes.length}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {user ? 'Synced to your account' : 'Draft ready in Studio'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Internships Tracked</p>
            <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {tracked.length}
              <span className="text-sm font-normal text-slate-400"> / {internships.length}</span>
            </p>
            <p className="text-xs text-slate-500 mt-0.5">Curated technical tracks</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Active Skills Listed</p>
            <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {skills.length}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">Used across MCP &amp; AI scoring</p>
          </div>
        </div>
      </section>

      {/* Core Workflows Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {quickModules.map((mod) => {
          const Icon = mod.icon;
          return (
            <div
              key={mod.tab}
              className="rounded-xl bg-white border border-slate-200 p-5 flex flex-col justify-between hover:border-slate-300 transition-colors"
            >
              <div>
                <div className="h-9 w-9 rounded-lg bg-slate-100 text-slate-800 flex items-center justify-center">
                  <Icon className="h-4 w-4" />
                </div>
                <h2 className="mt-4 text-base font-semibold text-slate-900">{mod.title}</h2>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{mod.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(mod.tab)}
                className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
              >
                <span>{mod.cta}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </section>

      {/* Two-Column Split: Candidate Skills Editor + Role Competency Benchmark */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 rounded-xl bg-white border border-slate-200 p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Your Active Skill Inventory</h2>
            <p className="text-xs text-slate-500 mt-1">
              Add languages, frameworks, and tools. Changes immediately feed into Skill Analysis,
              Internship Matching, and MCP tools.
            </p>

            <div className="mt-4 flex gap-2">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
                placeholder="Add a skill (e.g. Docker, Python, GraphQL)"
                className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
              <button
                type="button"
                onClick={handleAddSkill}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>Add</span>
              </button>
            </div>

            <div className="mt-5 divide-y divide-slate-100 border-t border-slate-100">
              {skills.length === 0 ? (
                <p className="py-6 text-sm text-slate-500">
                  No skills added yet. Add at least 3 technical skills to benchmark your readiness.
                </p>
              ) : (
                <div className="py-4 flex flex-wrap gap-2">
                  {skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800"
                    >
                      <span>{skill}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(skill)}
                        className="text-slate-400 hover:text-slate-800"
                        aria-label={`Remove ${skill}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
            <span className="text-xs text-slate-500">
              MCP Server exposes 4 live tools for IDE &amp; AI clients
            </span>
            <button
              type="button"
              onClick={() => onNavigate('mcp')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 hover:text-blue-600 whitespace-nowrap"
            >
              <Cpu className="h-3.5 w-3.5" />
              <span>Inspect MCP Server</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl bg-white border border-slate-200 p-6 flex flex-col justify-between">
          {currentMatrix && (
            <>
              <div>
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-base font-semibold text-slate-900">
                    Role Benchmark: {currentMatrix.role}
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {currentMatrix.track} · Core &amp; secondary competencies
                </p>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                  {currentMatrix.description}
                </p>

                <div className="mt-5 space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-slate-700">Core Competencies</p>
                    <p className="mt-1 text-sm text-slate-600">
                      {currentMatrix.coreSkills.join(' · ')}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-700">Recommended Deliverables</p>
                    <ul className="mt-1.5 space-y-1.5 text-sm text-slate-600 list-disc pl-4">
                      {currentMatrix.keyDeliverables.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => onNavigate('skills')}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
                >
                  <span>Analyze My Readiness</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
