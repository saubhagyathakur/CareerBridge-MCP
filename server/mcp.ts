import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { ROLE_COMPETENCIES } from './catalog.ts';
import { findMany } from './db.ts';
import { analyzeSkillGapAI, enhanceResumeAI } from './ai.ts';
import type { InternshipListing } from './types.ts';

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

export const MCP_TOOL_CATALOG: McpToolDefinitionMeta[] = [
  {
    name: 'analyze_skill_gap',
    title: 'Skill Gap Analyzer',
    description:
      'Compares candidate skills against target engineering or data role competencies and returns readiness score, missing skills, and a 4-week roadmap.',
    sampleArgs: {
      targetRole: 'Full-Stack Software Engineering Intern',
      currentSkills: ['React', 'JavaScript', 'HTML5', 'Git'],
      useAi: false,
    },
  },
  {
    name: 'match_internships',
    title: 'Internship Catalog Matcher',
    description:
      'Queries the CareerBridge internship database and ranks open internships by skill overlap, track, and work mode.',
    sampleArgs: {
      skills: ['TypeScript', 'React', 'Node.js', 'LLM APIs'],
      track: 'All',
      workMode: 'All',
    },
  },
  {
    name: 'tailor_resume_bullets',
    title: 'Resume Bullet Enhancer',
    description:
      'Transforms draft project or internship bullet points into metric-oriented statements tailored to a target role.',
    sampleArgs: {
      targetRole: 'AI / Applied ML Engineering Intern',
      bullets: [
        'Built a web app with Express and React for students to inspect resumes.',
        'Connected Gemini API to score skills and suggest internships.',
      ],
      useAi: false,
    },
  },
  {
    name: 'generate_career_roadmap',
    title: '4-Week Career Roadmap',
    description:
      'Returns the structured competency deliverables and weekly preparation milestones for a target role.',
    sampleArgs: {
      targetRole: 'AI / Applied ML Engineering Intern',
    },
  },
];

export const MCP_RESOURCE_CATALOG: McpResourceDefinitionMeta[] = [
  {
    name: 'internships_catalog',
    uri: 'careerbridge://internships/catalog',
    description: 'Live JSON catalog of curated technical internship listings.',
    mimeType: 'application/json',
  },
  {
    name: 'roles_competencies',
    uri: 'careerbridge://roles/competencies',
    description: 'Competency frameworks and core deliverables across engineering and data tracks.',
    mimeType: 'application/json',
  },
];

function normalizeSkill(s: string): string {
  return s.trim().toLowerCase();
}

function deterministicSkillDiff(targetRole: string, currentSkills: string[]) {
  const roleMatrix =
    ROLE_COMPETENCIES.find((r) => r.role.toLowerCase() === targetRole.toLowerCase()) ??
    ROLE_COMPETENCIES.find((r) =>
      r.role.toLowerCase().includes(targetRole.toLowerCase().split(' ')[0] ?? ''),
    ) ??
    ROLE_COMPETENCIES[0];

  const normalizedUser = currentSkills.map(normalizeSkill);
  const allRequired = [...roleMatrix.coreSkills, ...roleMatrix.secondarySkills];

  const matchedSkills: string[] = [];
  const developingSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const skill of roleMatrix.coreSkills) {
    const norm = normalizeSkill(skill);
    const exact = normalizedUser.some((u) => u === norm || norm.includes(u) || u.includes(norm));
    if (exact) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  }

  for (const skill of roleMatrix.secondarySkills) {
    const norm = normalizeSkill(skill);
    const exact = normalizedUser.some((u) => u === norm || norm.includes(u) || u.includes(norm));
    if (exact) {
      matchedSkills.push(skill);
    } else {
      developingSkills.push(skill);
    }
  }

  const coreWeight = roleMatrix.coreSkills.length * 2;
  const secondaryWeight = roleMatrix.secondarySkills.length;
  const earned =
    matchedSkills.filter((s) => roleMatrix.coreSkills.includes(s)).length * 2 +
    matchedSkills.filter((s) => roleMatrix.secondarySkills.includes(s)).length;
  const readinessScore = Math.min(
    100,
    Math.round((earned / Math.max(1, coreWeight + secondaryWeight)) * 100),
  );

  return {
    role: roleMatrix.role,
    track: roleMatrix.track,
    readinessScore,
    matchedSkills,
    developingSkills,
    missingSkills,
    totalBenchmarked: allRequired.length,
    deliverables: roleMatrix.keyDeliverables,
  };
}

async function runMatchInternships(args: {
  skills: string[];
  track?: string;
  workMode?: string;
}) {
  const listings = await findMany('internships');
  const normUserSkills = args.skills.map(normalizeSkill).filter(Boolean);

  const filtered = listings.filter((item: InternshipListing) => {
    const trackOk =
      !args.track || args.track === 'All' || item.track.toLowerCase() === args.track.toLowerCase();
    const modeOk =
      !args.workMode ||
      args.workMode === 'All' ||
      item.workMode.toLowerCase() === args.workMode.toLowerCase();
    return trackOk && modeOk;
  });

  const ranked = filtered
    .map((item) => {
      const reqMatches = item.requiredSkills.filter((req) =>
        normUserSkills.some(
          (u) => normalizeSkill(req).includes(u) || u.includes(normalizeSkill(req)),
        ),
      );
      const prefMatches = item.preferredSkills.filter((pref) =>
        normUserSkills.some(
          (u) => normalizeSkill(pref).includes(u) || u.includes(normalizeSkill(pref)),
        ),
      );
      const totalPossible = item.requiredSkills.length * 2 + item.preferredSkills.length;
      const earned = reqMatches.length * 2 + prefMatches.length;
      const matchScore = totalPossible > 0 ? Math.round((earned / totalPossible) * 100) : 50;
      const missingRequired = item.requiredSkills.filter((r) => !reqMatches.includes(r));

      return {
        id: item.id,
        title: item.title,
        company: item.company,
        location: item.location,
        workMode: item.workMode,
        track: item.track,
        stipend: item.stipend,
        matchScore,
        matchedSkills: [...reqMatches, ...prefMatches],
        missingRequired,
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore);

  return {
    totalMatched: ranked.length,
    results: ranked,
  };
}

export async function executeMcpTool(
  toolName: string,
  args: Record<string, unknown>,
): Promise<{
  jsonRpcRequest: Record<string, unknown>;
  jsonRpcResponse: Record<string, unknown>;
  parsedResult: unknown;
}> {
  const requestId = `req_${Date.now()}`;
  const jsonRpcRequest = {
    jsonrpc: '2.0',
    id: requestId,
    method: 'tools/call',
    params: {
      name: toolName,
      arguments: args,
    },
  };

  let parsedResult: unknown;

  switch (toolName) {
    case 'analyze_skill_gap': {
      const targetRole = typeof args.targetRole === 'string' ? args.targetRole : ROLE_COMPETENCIES[0].role;
      const currentSkills = Array.isArray(args.currentSkills)
        ? args.currentSkills.filter((s): s is string => typeof s === 'string')
        : [];
      const useAi = args.useAi === true;

      if (useAi) {
        parsedResult = await analyzeSkillGapAI({ targetRole, currentSkills });
      } else {
        parsedResult = deterministicSkillDiff(targetRole, currentSkills);
      }
      break;
    }

    case 'match_internships': {
      const skills = Array.isArray(args.skills)
        ? args.skills.filter((s): s is string => typeof s === 'string')
        : [];
      const track = typeof args.track === 'string' ? args.track : 'All';
      const workMode = typeof args.workMode === 'string' ? args.workMode : 'All';
      parsedResult = await runMatchInternships({ skills, track, workMode });
      break;
    }

    case 'tailor_resume_bullets': {
      const targetRole = typeof args.targetRole === 'string' ? args.targetRole : ROLE_COMPETENCIES[0].role;
      const bullets = Array.isArray(args.bullets)
        ? args.bullets.filter((b): b is string => typeof b === 'string')
        : [];
      const useAi = args.useAi === true;

      if (useAi) {
        parsedResult = await enhanceResumeAI({
          targetRole,
          summary: '',
          bullets,
          skills: [],
        });
      } else {
        parsedResult = {
          targetRole,
          enhancedBullets: bullets.map((b) => {
            const clean = b.trim().replace(/\.$/, '');
            return `Engineered and delivered ${clean.charAt(0).toLowerCase()}${clean.slice(1)}, aligned with ${targetRole} production quality standards.`;
          }),
          note: 'Set useAi: true to run full Gemini semantic rewriting with role-specific impact phrasing.',
        };
      }
      break;
    }

    case 'generate_career_roadmap': {
      const targetRole = typeof args.targetRole === 'string' ? args.targetRole : ROLE_COMPETENCIES[0].role;
      const matrix =
        ROLE_COMPETENCIES.find((r) => r.role.toLowerCase() === targetRole.toLowerCase()) ??
        ROLE_COMPETENCIES[0];

      parsedResult = {
        role: matrix.role,
        track: matrix.track,
        description: matrix.description,
        weeks: [
          {
            week: 'Week 1',
            focus: `Core Foundations (${matrix.coreSkills.slice(0, 3).join(', ')})`,
            deliverable: matrix.keyDeliverables[0],
          },
          {
            week: 'Week 2',
            focus: `Applied Architecture (${matrix.coreSkills.slice(3, 6).join(', ')})`,
            deliverable: matrix.keyDeliverables[1],
          },
          {
            week: 'Week 3',
            focus: `Production Polish (${matrix.secondarySkills.slice(0, 3).join(', ')})`,
            deliverable: matrix.keyDeliverables[2],
          },
          {
            week: 'Week 4',
            focus: 'Resume Tailoring & Mock Technical Walkthroughs',
            deliverable: 'Publish GitHub case study README and complete 3 timed role-specific interviews.',
          },
        ],
      };
      break;
    }

    default:
      throw new Error(`Unknown MCP tool: ${toolName}`);
  }

  const jsonRpcResponse = {
    jsonrpc: '2.0',
    id: requestId,
    result: {
      content: [
        {
          type: 'text',
          text: JSON.stringify(parsedResult, null, 2),
        },
      ],
    },
  };

  return { jsonRpcRequest, jsonRpcResponse, parsedResult };
}

export function createCareerBridgeMcpServer(): McpServer {
  const server = new McpServer({
    name: 'careerbridge-mcp',
    version: '1.0.0',
  });

  server.registerTool(
    'analyze_skill_gap',
    {
      title: 'Skill Gap Analyzer',
      description:
        'Compares candidate skills against target engineering or data role competencies and returns readiness score and gaps.',
      inputSchema: {
        targetRole: z.string().describe('Target internship or early-career role title'),
        currentSkills: z.array(z.string()).describe('Candidate current skills list'),
        useAi: z.boolean().optional().describe('Set true to invoke Gemini deep evaluation'),
      },
    },
    async ({ targetRole, currentSkills, useAi }) => {
      const { parsedResult } = await executeMcpTool('analyze_skill_gap', {
        targetRole,
        currentSkills,
        useAi,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(parsedResult, null, 2) }],
      };
    },
  );

  server.registerTool(
    'match_internships',
    {
      title: 'Internship Catalog Matcher',
      description: 'Ranks CareerBridge internships by skill overlap, track, and work mode.',
      inputSchema: {
        skills: z.array(z.string()).describe('Candidate skill tags'),
        track: z.string().optional().describe('Optional track filter'),
        workMode: z.string().optional().describe('Optional work mode filter (Remote, Hybrid, On-site)'),
      },
    },
    async ({ skills, track, workMode }) => {
      const { parsedResult } = await executeMcpTool('match_internships', {
        skills,
        track,
        workMode,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(parsedResult, null, 2) }],
      };
    },
  );

  server.registerTool(
    'tailor_resume_bullets',
    {
      title: 'Resume Bullet Enhancer',
      description: 'Rewrites resume bullets for a target role with crisp action verbs and impact framing.',
      inputSchema: {
        targetRole: z.string(),
        bullets: z.array(z.string()),
        useAi: z.boolean().optional(),
      },
    },
    async ({ targetRole, bullets, useAi }) => {
      const { parsedResult } = await executeMcpTool('tailor_resume_bullets', {
        targetRole,
        bullets,
        useAi,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(parsedResult, null, 2) }],
      };
    },
  );

  server.registerTool(
    'generate_career_roadmap',
    {
      title: '4-Week Career Roadmap',
      description: 'Returns a 4-week milestone preparation plan for a target engineering or data role.',
      inputSchema: {
        targetRole: z.string(),
      },
    },
    async ({ targetRole }) => {
      const { parsedResult } = await executeMcpTool('generate_career_roadmap', { targetRole });
      return {
        content: [{ type: 'text', text: JSON.stringify(parsedResult, null, 2) }],
      };
    },
  );

  server.registerResource(
    'internships_catalog',
    'careerbridge://internships/catalog',
    {
      title: 'CareerBridge Internship Catalog',
      description: 'Live JSON catalog of curated internship listings.',
      mimeType: 'application/json',
    },
    async (uri) => {
      const listings = await findMany('internships');
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: 'application/json',
            text: JSON.stringify(listings, null, 2),
          },
        ],
      };
    },
  );

  server.registerResource(
    'roles_competencies',
    'careerbridge://roles/competencies',
    {
      title: 'Role Competency Frameworks',
      description: 'Target role core and secondary skills with portfolio deliverables.',
      mimeType: 'application/json',
    },
    async (uri) => {
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: 'application/json',
            text: JSON.stringify(ROLE_COMPETENCIES, null, 2),
          },
        ],
      };
    },
  );

  return server;
}

export async function handleMcpHttpRequest(req: Request, res: Response): Promise<void> {
  const server = createCareerBridgeMcpServer();
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });

  res.on('close', () => {
    void transport.close();
    void server.close();
  });

  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
}
