export type WorkspaceTab =
  | 'overview'
  | 'guidance'
  | 'resume'
  | 'skills'
  | 'internships'
  | 'mcp';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: 'candidate' | 'admin';
  targetRole: string;
  university: string;
  graduationYear: string;
  skills: string[];
  createdAt: string;
}

export interface RoleCompetencyMatrix {
  role: string;
  track: string;
  description: string;
  coreSkills: string[];
  secondarySkills: string[];
  keyDeliverables: string[];
}

export interface ResumeExperienceItem {
  id: string;
  role: string;
  organization: string;
  duration: string;
  location: string;
  bullets: string[];
}

export interface ResumeProjectItem {
  id: string;
  name: string;
  techStack: string;
  link: string;
  bullets: string[];
}

export interface ResumeEducationItem {
  id: string;
  institution: string;
  degree: string;
  graduation: string;
  gpa: string;
  coursework: string;
}

export interface ResumeDocument {
  id: string;
  userId: string;
  title: string;
  targetRole: string;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  links: string;
  summary: string;
  skills: {
    languages: string[];
    frameworks: string[];
    tools: string[];
  };
  experience: ResumeExperienceItem[];
  projects: ResumeProjectItem[];
  education: ResumeEducationItem[];
  updatedAt: string;
}

export interface SkillGapItem {
  skill: string;
  category: 'Core' | 'Tooling' | 'Architecture' | 'Domain';
  status: 'matched' | 'developing' | 'missing';
  importance: 'High' | 'Medium' | 'Foundational';
  recommendation: string;
}

export interface RoadmapMilestone {
  week: string;
  focus: string;
  deliverable: string;
  resourceHint: string;
}

export interface SkillAnalysisRecord {
  id: string;
  userId: string;
  targetRole: string;
  readinessScore: number;
  summary: string;
  matchedSkills: string[];
  developingSkills: string[];
  missingSkills: string[];
  breakdown: SkillGapItem[];
  roadmap: RoadmapMilestone[];
  createdAt: string;
}

export interface InternshipListing {
  id: string;
  title: string;
  company: string;
  location: string;
  workMode: 'Remote' | 'Hybrid' | 'On-site';
  track: string;
  stipend: string;
  duration: string;
  deadline: string;
  requiredSkills: string[];
  preferredSkills: string[];
  description: string;
  applyUrl: string;
}

export interface InternshipMatchAIItem {
  internshipId: string;
  matchScore: number;
  fitSummary: string;
  matchedSkills: string[];
  missingSkills: string[];
  prepTip: string;
}

export interface TrackedInternship {
  id: string;
  userId: string;
  internshipId: string;
  status: 'saved' | 'applied' | 'interviewing';
  notes: string;
  matchScore?: number;
  updatedAt: string;
}

export interface GuidanceMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mcpToolsUsed?: string[];
  actionItems?: string[];
  createdAt: string;
}

export interface McpToolDefinitionMeta {
  name: string;
  title: string;
  description: string;
  sampleArgs: Record<string, unknown>;
}

export interface McpResourceDefinitionMeta {
  name: string;
  uri: string;
  description: string;
  mimeType: string;
}

export interface McpManifestResponse {
  server: {
    name: string;
    version: string;
    transport: string;
    endpoint: string;
  };
  tools: McpToolDefinitionMeta[];
  resources: McpResourceDefinitionMeta[];
  clientConfigSnippet: Record<string, unknown>;
}
