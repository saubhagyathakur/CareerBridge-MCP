import crypto from 'node:crypto';
import express, { type Router } from 'express';
import {
  analyzeSkillGapAI,
  careerGuidanceAI,
  enhanceResumeAI,
  matchInternshipsAI,
} from './ai.ts';
import {
  type AuthenticatedRequest,
  hashPassword,
  optionalAuth,
  requireAuth,
  signAuthToken,
  toPublicUser,
  verifyPassword,
} from './auth.ts';
import { ROLE_COMPETENCIES } from './catalog.ts';
import {
  deleteOne,
  findMany,
  findOne,
  getStorageMode,
  insertOne,
  sanitizeInputObject,
  upsertOne,
} from './db.ts';
import {
  executeMcpTool,
  handleMcpHttpRequest,
  MCP_RESOURCE_CATALOG,
  MCP_TOOL_CATALOG,
} from './mcp.ts';
import type {
  GuidanceMessage,
  InternshipListing,
  ResumeDocument,
  SkillAnalysisRecord,
  TrackedInternship,
  UserRecord,
} from './types.ts';

function createDefaultResume(user: Pick<UserRecord, 'id' | 'name' | 'email' | 'targetRole' | 'university' | 'graduationYear' | 'skills'>): ResumeDocument {
  return {
    id: `res_${crypto.randomUUID()}`,
    userId: user.id,
    title: `${user.targetRole} — Primary Resume`,
    targetRole: user.targetRole,
    fullName: user.name,
    email: user.email,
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
        institution: user.university || 'Pacific Institute of Technology',
        degree: 'B.S. in Computer Science',
        graduation: `Expected May ${user.graduationYear || '2027'}`,
        gpa: '3.84 / 4.00',
        coursework: 'Data Structures, Distributed Systems, Databases, Machine Learning',
      },
    ],
    updatedAt: new Date().toISOString(),
  };
}

export function createApiRouter(): Router {
  const router = express.Router();

  router.get('/health', (_req, res) => {
    res.json({
      ok: true,
      storageMode: getStorageMode(),
      mcpServer: 'careerbridge-mcp',
      timestamp: new Date().toISOString(),
    });
  });

  // ---------------------------------------------------------------------------
  // Authentication (JWT + scrypt)
  // ---------------------------------------------------------------------------
  router.post('/auth/register', async (req, res) => {
    try {
      const body = sanitizeInputObject(req.body ?? {}) as Record<string, unknown>;
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      const targetRole =
        typeof body.targetRole === 'string' && body.targetRole.trim()
          ? body.targetRole.trim()
          : ROLE_COMPETENCIES[0].role;
      const university =
        typeof body.university === 'string' ? body.university.trim() : 'State University';
      const graduationYear =
        typeof body.graduationYear === 'string' ? body.graduationYear.trim() : '2027';

      if (!name || !email || !email.includes('@')) {
        res.status(400).json({ error: 'Please provide a valid name and email address.' });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ error: 'Password must be at least 6 characters.' });
        return;
      }

      const existing = await findOne('users', { email });
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const user: UserRecord = {
        id: `usr_${crypto.randomUUID()}`,
        name,
        email,
        passwordHash: hashPassword(password),
        role: 'candidate',
        targetRole,
        university,
        graduationYear,
        skills: ['TypeScript', 'React', 'Node.js', 'Git'],
        createdAt: new Date().toISOString(),
      };

      await insertOne('users', user);
      await insertOne('resumes', createDefaultResume(user));

      const token = signAuthToken(user);
      res.status(201).json({ token, user: toPublicUser(user) });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Registration failed.' });
    }
  });

  router.post('/auth/login', async (req, res) => {
    try {
      const body = sanitizeInputObject(req.body ?? {}) as Record<string, unknown>;
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body.password === 'string' ? body.password : '';

      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }

      const user = await findOne('users', { email });
      if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const token = signAuthToken(user);
      res.json({ token, user: toPublicUser(user) });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Sign-in failed.' });
    }
  });

  router.post('/auth/demo', async (_req, res) => {
    try {
      const demoEmail = 'alex.chen@careerbridge.demo';
      let demoUser = await findOne('users', { email: demoEmail });

      if (!demoUser) {
        demoUser = {
          id: 'usr_demo_candidate',
          name: 'Alex Chen',
          email: demoEmail,
          passwordHash: '',
          role: 'candidate',
          targetRole: 'Full-Stack Software Engineering Intern',
          university: 'Pacific Institute of Technology',
          graduationYear: '2027',
          skills: ['TypeScript', 'React', 'Node.js', 'Express', 'MongoDB', 'Git', 'Tailwind CSS'],
          createdAt: new Date().toISOString(),
        };
        await insertOne('users', demoUser);
        await insertOne('resumes', createDefaultResume(demoUser));
      }

      const token = signAuthToken(demoUser);
      res.json({ token, user: toPublicUser(demoUser) });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Demo sign-in failed.' });
    }
  });

  router.get('/auth/me', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const user = await findOne('users', { id: req.auth!.sub });
      if (!user) {
        res.status(404).json({ error: 'User profile not found.' });
        return;
      }
      res.json({ user: toPublicUser(user) });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load profile.' });
    }
  });

  router.put('/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const user = await findOne('users', { id: req.auth!.sub });
      if (!user) {
        res.status(404).json({ error: 'User profile not found.' });
        return;
      }
      const body = sanitizeInputObject(req.body ?? {}) as Record<string, unknown>;
      const updated: UserRecord = {
        ...user,
        name: typeof body.name === 'string' && body.name.trim() ? body.name.trim() : user.name,
        targetRole:
          typeof body.targetRole === 'string' && body.targetRole.trim()
            ? body.targetRole.trim()
            : user.targetRole,
        university:
          typeof body.university === 'string' ? body.university.trim() : user.university,
        graduationYear:
          typeof body.graduationYear === 'string'
            ? body.graduationYear.trim()
            : user.graduationYear,
        skills: Array.isArray(body.skills)
          ? body.skills
              .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
              .map((s) => s.trim())
          : user.skills,
      };
      await upsertOne('users', { id: user.id }, updated);
      res.json({ user: toPublicUser(updated) });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Profile update failed.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Competency Frameworks
  // ---------------------------------------------------------------------------
  router.get('/roles', (_req, res) => {
    res.json({ roles: ROLE_COMPETENCIES });
  });

  // ---------------------------------------------------------------------------
  // Resume Studio CRUD + AI Enhancement
  // ---------------------------------------------------------------------------
  router.get('/resumes', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const resumes = await findMany('resumes', { userId: req.auth!.sub });
      res.json({ resumes });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load resumes.' });
    }
  });

  router.post('/resumes', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const body = sanitizeInputObject(req.body ?? {}) as Partial<ResumeDocument>;
      const resume: ResumeDocument = {
        id: `res_${crypto.randomUUID()}`,
        userId: req.auth!.sub,
        title: typeof body.title === 'string' && body.title.trim() ? body.title.trim() : 'Untitled Resume',
        targetRole:
          typeof body.targetRole === 'string' && body.targetRole.trim()
            ? body.targetRole.trim()
            : ROLE_COMPETENCIES[0].role,
        fullName: typeof body.fullName === 'string' ? body.fullName : req.auth!.name,
        email: typeof body.email === 'string' ? body.email : req.auth!.email,
        phone: typeof body.phone === 'string' ? body.phone : '',
        location: typeof body.location === 'string' ? body.location : '',
        links: typeof body.links === 'string' ? body.links : '',
        summary: typeof body.summary === 'string' ? body.summary : '',
        skills: body.skills ?? { languages: [], frameworks: [], tools: [] },
        experience: Array.isArray(body.experience) ? body.experience : [],
        projects: Array.isArray(body.projects) ? body.projects : [],
        education: Array.isArray(body.education) ? body.education : [],
        updatedAt: new Date().toISOString(),
      };
      await insertOne('resumes', resume);
      res.status(201).json({ resume });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to create resume.' });
    }
  });

  router.put('/resumes/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const existing = await findOne('resumes', { id: req.params.id });
      if (!existing) {
        res.status(404).json({ error: 'Resume not found.' });
        return;
      }
      if (existing.userId !== req.auth!.sub) {
        res.status(403).json({ error: 'Not authorized to modify this resume.' });
        return;
      }

      const body = sanitizeInputObject(req.body ?? {}) as Partial<ResumeDocument>;
      const updated: ResumeDocument = {
        ...existing,
        ...body,
        id: existing.id,
        userId: existing.userId,
        updatedAt: new Date().toISOString(),
      };
      await upsertOne('resumes', { id: existing.id }, updated);
      res.json({ resume: updated });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save resume.' });
    }
  });

  router.delete('/resumes/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const existing = await findOne('resumes', { id: req.params.id });
      if (!existing) {
        res.status(404).json({ error: 'Resume not found.' });
        return;
      }
      if (existing.userId !== req.auth!.sub) {
        res.status(403).json({ error: 'Not authorized to delete this resume.' });
        return;
      }
      await deleteOne('resumes', { id: existing.id });
      res.json({ deleted: true });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete resume.' });
    }
  });

  router.post('/ai/resume-enhance', optionalAuth, async (req, res) => {
    try {
      const body = sanitizeInputObject(req.body ?? {}) as Record<string, unknown>;
      const targetRole =
        typeof body.targetRole === 'string' && body.targetRole.trim()
          ? body.targetRole.trim()
          : ROLE_COMPETENCIES[0].role;
      const summary = typeof body.summary === 'string' ? body.summary : '';
      const bullets = Array.isArray(body.bullets)
        ? body.bullets.filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
        : [];
      const skills = Array.isArray(body.skills)
        ? body.skills.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        : [];

      if (bullets.length === 0 && !summary.trim()) {
        res.status(400).json({ error: 'Provide a summary or at least one experience bullet to enhance.' });
        return;
      }

      const result = await enhanceResumeAI({ targetRole, summary, bullets, skills });
      res.json(result);
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'AI resume enhancement failed.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Skill Gap Analysis
  // ---------------------------------------------------------------------------
  router.get('/skill-analyses', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const analyses = await findMany('skillAnalyses', { userId: req.auth!.sub });
      analyses.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      res.json({ analyses });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load skill analyses.' });
    }
  });

  router.post('/ai/skill-analysis', optionalAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const body = sanitizeInputObject(req.body ?? {}) as Record<string, unknown>;
      const targetRole =
        typeof body.targetRole === 'string' && body.targetRole.trim()
          ? body.targetRole.trim()
          : ROLE_COMPETENCIES[0].role;
      const currentSkills = Array.isArray(body.currentSkills)
        ? body.currentSkills.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        : [];
      const resumeText = typeof body.resumeText === 'string' ? body.resumeText.trim() : undefined;
      const jobDescription =
        typeof body.jobDescription === 'string' ? body.jobDescription.trim() : undefined;

      const aiResult = await analyzeSkillGapAI({
        targetRole,
        currentSkills,
        resumeText,
        jobDescription,
      });

      const record: SkillAnalysisRecord = {
        id: `ska_${crypto.randomUUID()}`,
        userId: req.auth?.sub ?? 'guest',
        targetRole,
        readinessScore: aiResult.readinessScore,
        summary: aiResult.summary,
        matchedSkills: aiResult.matchedSkills,
        developingSkills: aiResult.developingSkills,
        missingSkills: aiResult.missingSkills,
        breakdown: aiResult.breakdown,
        roadmap: aiResult.roadmap,
        createdAt: new Date().toISOString(),
      };

      if (req.auth?.sub) {
        await insertOne('skillAnalyses', record);
      }

      res.json({ analysis: record });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'AI skill analysis failed.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Internship Matcher & Application Tracker
  // ---------------------------------------------------------------------------
  router.get('/internships', optionalAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const listings = await findMany('internships');
      const tracked = req.auth?.sub
        ? await findMany('trackedInternships', { userId: req.auth.sub })
        : [];
      res.json({ internships: listings, tracked });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load internships.' });
    }
  });

  router.post('/ai/internship-match', optionalAuth, async (req, res) => {
    try {
      const body = sanitizeInputObject(req.body ?? {}) as Record<string, unknown>;
      const targetRole =
        typeof body.targetRole === 'string' && body.targetRole.trim()
          ? body.targetRole.trim()
          : ROLE_COMPETENCIES[0].role;
      const skills = Array.isArray(body.skills)
        ? body.skills.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        : [];
      const experienceSummary =
        typeof body.experienceSummary === 'string' ? body.experienceSummary.trim() : '';

      const listings: InternshipListing[] = await findMany('internships');
      const matches = await matchInternshipsAI({
        targetRole,
        skills,
        experienceSummary,
        internships: listings,
      });

      res.json({ matches });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'AI internship matching failed.' });
    }
  });

  router.post('/internships/track', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const body = sanitizeInputObject(req.body ?? {}) as Record<string, unknown>;
      const internshipId = typeof body.internshipId === 'string' ? body.internshipId.trim() : '';
      const status =
        body.status === 'saved' || body.status === 'applied' || body.status === 'interviewing'
          ? body.status
          : 'saved';
      const notes = typeof body.notes === 'string' ? body.notes.slice(0, 500) : '';
      const matchScore = typeof body.matchScore === 'number' ? body.matchScore : undefined;

      if (!internshipId) {
        res.status(400).json({ error: 'internshipId is required.' });
        return;
      }

      const record: TrackedInternship = {
        id: `trk_${req.auth!.sub}_${internshipId}`,
        userId: req.auth!.sub,
        internshipId,
        status,
        notes,
        matchScore,
        updatedAt: new Date().toISOString(),
      };
      await upsertOne('trackedInternships', { id: record.id }, record);
      res.json({ tracked: record });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to track internship.' });
    }
  });

  router.delete('/internships/track/:internshipId', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const id = `trk_${req.auth!.sub}_${req.params.internshipId}`;
      const deleted = await deleteOne('trackedInternships', { id });
      res.json({ deleted });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to remove tracking.' });
    }
  });

  // ---------------------------------------------------------------------------
  // AI Career Guidance (Backed by MCP Server Tools + Gemini)
  // ---------------------------------------------------------------------------
  router.get('/guidance/history', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const messages = await findMany('guidanceMessages', { userId: req.auth!.sub });
      messages.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      res.json({ messages });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load chat history.' });
    }
  });

  router.delete('/guidance/history', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const existing = await findMany('guidanceMessages', { userId: req.auth!.sub });
      for (const msg of existing) {
        await deleteOne('guidanceMessages', { id: msg.id });
      }
      res.json({ cleared: true });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to clear history.' });
    }
  });

  router.post('/ai/guidance', optionalAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const body = sanitizeInputObject(req.body ?? {}) as Record<string, unknown>;
      const message = typeof body.message === 'string' ? body.message.trim() : '';
      if (!message) {
        res.status(400).json({ error: 'Please enter a career question.' });
        return;
      }

      const user = req.auth?.sub ? await findOne('users', { id: req.auth.sub }) : null;
      const targetRole =
        (typeof body.targetRole === 'string' && body.targetRole.trim()) ||
        user?.targetRole ||
        ROLE_COMPETENCIES[0].role;
      const skills = Array.isArray(body.skills)
        ? body.skills.filter((s): s is string => typeof s === 'string')
        : user?.skills ?? ['TypeScript', 'React', 'Node.js'];

      const clientHistory = Array.isArray(body.history)
        ? body.history
            .filter(
              (h): h is { role: 'user' | 'assistant'; content: string } =>
                typeof h === 'object' &&
                h !== null &&
                ((h as Record<string, unknown>).role === 'user' ||
                  (h as Record<string, unknown>).role === 'assistant') &&
                typeof (h as Record<string, unknown>).content === 'string',
            )
            .slice(-6)
        : [];

      // Run relevant MCP tools dynamically to ground Gemini guidance in real server tools
      const lower = message.toLowerCase();
      const mcpToolsUsed: string[] = [];
      const mcpOutputs: string[] = [];

      if (lower.includes('skill') || lower.includes('gap') || lower.includes('learn') || lower.includes('prepare')) {
        const resGap = await executeMcpTool('analyze_skill_gap', {
          targetRole,
          currentSkills: skills,
          useAi: false,
        });
        mcpToolsUsed.push('analyze_skill_gap');
        mcpOutputs.push(`MCP analyze_skill_gap:\n${JSON.stringify(resGap.parsedResult)}`);
      }

      if (lower.includes('intern') || lower.includes('job') || lower.includes('apply') || lower.includes('company') || lower.includes('match')) {
        const resMatch = await executeMcpTool('match_internships', {
          skills,
          track: 'All',
          workMode: 'All',
        });
        mcpToolsUsed.push('match_internships');
        mcpOutputs.push(`MCP match_internships:\n${JSON.stringify(resMatch.parsedResult)}`);
      }

      if (mcpToolsUsed.length === 0 || lower.includes('roadmap') || lower.includes('plan') || lower.includes('week')) {
        const resPlan = await executeMcpTool('generate_career_roadmap', { targetRole });
        mcpToolsUsed.push('generate_career_roadmap');
        mcpOutputs.push(`MCP generate_career_roadmap:\n${JSON.stringify(resPlan.parsedResult)}`);
      }

      const aiResult = await careerGuidanceAI({
        message,
        history: clientHistory,
        userContext: {
          name: user?.name ?? 'Candidate',
          targetRole,
          skills,
          university: user?.university,
        },
        mcpToolResults: mcpOutputs.join('\n\n'),
      });

      const userMsgId = `msg_${crypto.randomUUID()}`;
      const assistantMsgId = `msg_${crypto.randomUUID()}`;
      const now = Date.now();

      if (user) {
        const userRecord: GuidanceMessage = {
          id: userMsgId,
          userId: user.id,
          role: 'user',
          content: message,
          createdAt: new Date(now).toISOString(),
        };
        const assistantRecord: GuidanceMessage = {
          id: assistantMsgId,
          userId: user.id,
          role: 'assistant',
          content: aiResult.reply,
          mcpToolsUsed,
          actionItems: aiResult.actionItems,
          createdAt: new Date(now + 1).toISOString(),
        };
        await insertOne('guidanceMessages', userRecord);
        await insertOne('guidanceMessages', assistantRecord);
      }

      res.json({
        reply: aiResult.reply,
        actionItems: aiResult.actionItems,
        mcpToolsUsed,
        mcpContextPreview: mcpOutputs.join('\n\n'),
      });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Career guidance request failed.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Model Context Protocol (MCP) Endpoints & Inspector API
  // ---------------------------------------------------------------------------
  router.get('/mcp/manifest', (req, res) => {
    const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'http';
    const host = req.headers['x-forwarded-host'] || req.get('host') || 'localhost:3000';
    const mcpEndpoint = `${protocol}://${host}/api/mcp`;

    res.json({
      server: {
        name: 'careerbridge-mcp',
        version: '1.0.0',
        transport: 'Streamable HTTP (JSON-RPC 2.0)',
        endpoint: mcpEndpoint,
      },
      tools: MCP_TOOL_CATALOG,
      resources: MCP_RESOURCE_CATALOG,
      clientConfigSnippet: {
        mcpServers: {
          careerbridge: {
            url: mcpEndpoint,
          },
        },
      },
    });
  });

  router.post('/mcp/call', async (req, res) => {
    const started = Date.now();
    try {
      const body = sanitizeInputObject(req.body ?? {}) as Record<string, unknown>;
      const toolName = typeof body.toolName === 'string' ? body.toolName.trim() : '';
      const args =
        typeof body.arguments === 'object' && body.arguments !== null
          ? (body.arguments as Record<string, unknown>)
          : {};

      if (!toolName) {
        res.status(400).json({ error: 'toolName is required.' });
        return;
      }

      const execution = await executeMcpTool(toolName, args);
      res.json({
        ...execution,
        durationMs: Date.now() - started,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'MCP tool invocation failed.',
        durationMs: Date.now() - started,
      });
    }
  });

  router.get('/mcp/resource', async (req, res) => {
    const uri = typeof req.query.uri === 'string' ? req.query.uri : '';
    try {
      if (uri === 'careerbridge://internships/catalog') {
        const listings = await findMany('internships');
        res.json({ uri, mimeType: 'application/json', data: listings });
        return;
      }
      if (uri === 'careerbridge://roles/competencies') {
        res.json({ uri, mimeType: 'application/json', data: ROLE_COMPETENCIES });
        return;
      }
      res.status(404).json({ error: `Unknown MCP resource URI: ${uri}` });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to read MCP resource.' });
    }
  });

  // Live MCP Streamable HTTP endpoint for VS Code / Cursor / Claude Desktop / Inspector
  router.all('/mcp', async (req, res) => {
    try {
      await handleMcpHttpRequest(req, res);
    } catch (err) {
      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: '2.0',
          error: {
            code: -32603,
            message: err instanceof Error ? err.message : 'Internal MCP transport error',
          },
          id: null,
        });
      }
    }
  });

  return router;
}
