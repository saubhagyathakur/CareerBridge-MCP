import { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  Compass,
  Cpu,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Target,
  UserCheck,
  X,
} from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { GuidanceView } from './components/GuidanceView';
import { InternshipMatcherView } from './components/InternshipMatcherView';
import { McpConsoleView } from './components/McpConsoleView';
import { OverviewView } from './components/OverviewView';
import { ResumeStudioView } from './components/ResumeStudioView';
import { SkillAnalysisView } from './components/SkillAnalysisView';
import { UserAvatar } from './components/UserAvatar';
import { apiRequest } from './lib/api';
import type {
  GuidanceMessage,
  InternshipListing,
  PublicUser,
  ResumeDocument,
  RoleCompetencyMatrix,
  SkillAnalysisRecord,
  TrackedInternship,
  WorkspaceTab,
} from './types';

const INITIAL_RESUME_DRAFT: ResumeDocument = {
  id: 'local_starter_resume',
  userId: 'guest',
  title: 'Full-Stack Software Engineering Intern — Draft',
  targetRole: 'Full-Stack Software Engineering Intern',
  fullName: 'Alex Chen',
  email: 'alex.chen@university.edu',
  phone: '(415) 555-0194',
  location: 'San Francisco, CA',
  links: 'github.com/alexchen · linkedin.com/in/alexchen',
  summary:
    'Computer Science undergraduate focused on full-stack TypeScript systems, Express APIs, and applied AI workflows using Model Context Protocol servers.',
  skills: {
    languages: ['TypeScript', 'JavaScript', 'Python', 'SQL'],
    frameworks: ['React', 'Node.js', 'Express', 'Tailwind CSS'],
    tools: ['MongoDB', 'Git', 'Docker', 'Model Context Protocol (MCP)'],
  },
  experience: [
    {
      id: 'exp-1',
      role: 'Software Engineering Student Researcher',
      organization: 'University Systems Lab',
      duration: 'May 2026 – Present',
      location: 'Campus Lab',
      bullets: [
        'Built a React and Node.js analytics portal used by 140+ students to inspect experiment benchmarks.',
        'Implemented JWT authentication and MongoDB document indexing, cutting query latency by 38%.',
      ],
    },
  ],
  projects: [
    {
      id: 'proj-1',
      name: 'CampusCode Review Assistant',
      techStack: 'TypeScript, React, Express, MCP',
      link: 'github.com/alexchen/campuscode-mcp',
      bullets: [
        'Designed an MCP server exposing repository diff tools to IDE assistants with schema-validated JSON-RPC responses.',
        'Automated unit-test coverage reports across 18 student repositories.',
      ],
    },
  ],
  education: [
    {
      id: 'edu-1',
      institution: 'Pacific Institute of Technology',
      degree: 'B.S. in Computer Science',
      graduation: 'Expected May 2027',
      gpa: '3.84 / 4.00',
      coursework: 'Data Structures, Distributed Systems, Databases, Machine Learning',
    },
  ],
  updatedAt: new Date().toISOString(),
};

const NAV_ITEMS: Array<{
  id: WorkspaceTab;
  label: string;
  breadcrumb: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', breadcrumb: 'Overview', icon: LayoutDashboard },
  { id: 'guidance', label: 'Career Guidance', breadcrumb: 'AI Career Guidance', icon: Compass },
  { id: 'resume', label: 'Resume Studio', breadcrumb: 'Resume Studio', icon: FileText },
  { id: 'skills', label: 'Skill Analysis', breadcrumb: 'Skill Gap Analysis', icon: Target },
  { id: 'internships', label: 'Internship Matcher', breadcrumb: 'Internship Matcher', icon: Briefcase },
  { id: 'mcp', label: 'MCP Server', breadcrumb: 'MCP Server Console', icon: Cpu },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // JWT token kept strictly in React memory
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<PublicUser | null>(null);

  const [storageMode, setStorageMode] = useState<string>('embedded');
  const [roles, setRoles] = useState<RoleCompetencyMatrix[]>([]);
  const [targetRole, setTargetRole] = useState<string>('Full-Stack Software Engineering Intern');
  const [skills, setSkills] = useState<string[]>([
    'TypeScript',
    'React',
    'Node.js',
    'Express',
    'MongoDB',
    'Git',
  ]);

  const [resumes, setResumes] = useState<ResumeDocument[]>([]);
  const [activeResume, setActiveResume] = useState<ResumeDocument>(INITIAL_RESUME_DRAFT);
  const [analyses, setAnalyses] = useState<SkillAnalysisRecord[]>([]);
  const [internships, setInternships] = useState<InternshipListing[]>([]);
  const [tracked, setTracked] = useState<TrackedInternship[]>([]);
  const [guidanceMessages, setGuidanceMessages] = useState<GuidanceMessage[]>([]);

  const loadPublicBootstrap = useCallback(async () => {
    try {
      const [healthRes, rolesRes, internshipsRes] = await Promise.all([
        apiRequest<{ storageMode: string }>('/api/health'),
        apiRequest<{ roles: RoleCompetencyMatrix[] }>('/api/roles'),
        apiRequest<{ internships: InternshipListing[]; tracked: TrackedInternship[] }>(
          '/api/internships',
        ),
      ]);
      setStorageMode(healthRes.storageMode);
      setRoles(rolesRes.roles);
      setInternships(internshipsRes.internships);
    } catch (err) {
      console.error('Bootstrap error:', err);
    }
  }, []);

  const loadAuthenticatedWorkspace = useCallback(async (authToken: string) => {
    try {
      const [resumesRes, analysesRes, internshipsRes, guidanceRes] = await Promise.all([
        apiRequest<{ resumes: ResumeDocument[] }>('/api/resumes', { token: authToken }),
        apiRequest<{ analyses: SkillAnalysisRecord[] }>('/api/skill-analyses', {
          token: authToken,
        }),
        apiRequest<{ internships: InternshipListing[]; tracked: TrackedInternship[] }>(
          '/api/internships',
          { token: authToken },
        ),
        apiRequest<{ messages: GuidanceMessage[] }>('/api/guidance/history', {
          token: authToken,
        }),
      ]);

      setResumes(resumesRes.resumes);
      if (resumesRes.resumes.length > 0) {
        setActiveResume(resumesRes.resumes[0]);
      }
      setAnalyses(analysesRes.analyses);
      setInternships(internshipsRes.internships);
      setTracked(internshipsRes.tracked);
      setGuidanceMessages(guidanceRes.messages);
    } catch (err) {
      console.error('Authenticated workspace load failed:', err);
    }
  }, []);

  useEffect(() => {
    void loadPublicBootstrap();
  }, [loadPublicBootstrap]);

  function handleAuthenticated(newToken: string, authedUser: PublicUser) {
    setToken(newToken);
    setUser(authedUser);
    setTargetRole(authedUser.targetRole);
    setSkills(authedUser.skills);
    void loadAuthenticatedWorkspace(newToken);
  }

  function handleSignOut() {
    setToken(null);
    setUser(null);
    setResumes([]);
    setAnalyses([]);
    setTracked([]);
    setGuidanceMessages([]);
    setActiveResume(INITIAL_RESUME_DRAFT);
  }

  async function handleUpdateTargetRole(nextRole: string) {
    setTargetRole(nextRole);
    if (token) {
      try {
        const res = await apiRequest<{ user: PublicUser }>('/api/profile', {
          method: 'PUT',
          token,
          body: { targetRole: nextRole },
        });
        setUser(res.user);
      } catch {
        // non-blocking
      }
    }
  }

  async function handleUpdateSkills(nextSkills: string[]) {
    setSkills(nextSkills);
    if (token) {
      try {
        const res = await apiRequest<{ user: PublicUser }>('/api/profile', {
          method: 'PUT',
          token,
          body: { skills: nextSkills },
        });
        setUser(res.user);
      } catch {
        // non-blocking
      }
    }
  }

  const currentNav = NAV_ITEMS.find((item) => item.id === activeTab) ?? NAV_ITEMS[0];

  const resumeSummaryText = [
    activeResume.summary,
    ...activeResume.experience.flatMap((e) => e.bullets),
    ...activeResume.projects.flatMap((p) => p.bullets),
  ].join(' ');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[260px] lg:shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            CareerBridge MCP
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1" aria-label="Workspace navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200">
          {user ? (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <UserAvatar
                  src="/src/assets/images/avatar_candidate_profile_1796722506468.jpg"
                  alt={user.name}
                  sizeClass="h-9 w-9"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">{user.name}</p>
                  <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors shrink-0"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Sign In / Create Account
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-50 w-72 max-w-[85vw] bg-white h-full border-r border-slate-200 flex flex-col">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="text-base font-bold text-slate-900">CareerBridge MCP</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900"
                aria-label="Close navigation menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium ${
                      active
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-8 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="text-sm text-slate-500 truncate">
              <span>CareerBridge</span>
              <span className="mx-2" aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900">{currentNav.breadcrumb}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-slate-600 whitespace-nowrap">
                <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span>JWT Session Active</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1280px] w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewView
              user={user}
              targetRole={targetRole}
              skills={skills}
              roles={roles}
              resumes={resumes}
              analyses={analyses}
              internships={internships}
              tracked={tracked}
              storageMode={storageMode}
              onChangeTargetRole={(r) => void handleUpdateTargetRole(r)}
              onUpdateSkills={(s) => void handleUpdateSkills(s)}
              onNavigate={setActiveTab}
              onOpenAuth={() => setAuthModalOpen(true)}
            />
          )}

          {activeTab === 'guidance' && (
            <GuidanceView
              token={token}
              targetRole={targetRole}
              skills={skills}
              messages={guidanceMessages}
              onMessagesChange={setGuidanceMessages}
            />
          )}

          {activeTab === 'resume' && (
            <ResumeStudioView
              token={token}
              roles={roles}
              resumes={resumes}
              activeResume={activeResume}
              onChangeActiveResume={setActiveResume}
              onResumesUpdated={setResumes}
              onOpenAuth={() => setAuthModalOpen(true)}
            />
          )}

          {activeTab === 'skills' && (
            <SkillAnalysisView
              token={token}
              targetRole={targetRole}
              skills={skills}
              roles={roles}
              analyses={analyses}
              resumeText={resumeSummaryText}
              onChangeTargetRole={(r) => void handleUpdateTargetRole(r)}
              onAnalysisCreated={(analysis) => setAnalyses((prev) => [analysis, ...prev])}
            />
          )}

          {activeTab === 'internships' && (
            <InternshipMatcherView
              token={token}
              targetRole={targetRole}
              skills={skills}
              resumeSummary={resumeSummaryText}
              internships={internships}
              tracked={tracked}
              onTrackedChange={setTracked}
              onOpenAuth={() => setAuthModalOpen(true)}
            />
          )}

          {activeTab === 'mcp' && <McpConsoleView />}
        </main>
      </div>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        roles={roles}
        onAuthenticated={handleAuthenticated}
      />
    </div>
  );
}
