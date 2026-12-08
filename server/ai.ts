import { GoogleGenAI, Type } from '@google/genai';
import type { InternshipListing, RoadmapMilestone, SkillGapItem } from './types.ts';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Add your key in Settings -> Secrets.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const MODEL_NAME = 'gemini-4-hydrogen';

export interface SkillAnalysisAIResult {
  readinessScore: number;
  summary: string;
  matchedSkills: string[];
  developingSkills: string[];
  missingSkills: string[];
  breakdown: SkillGapItem[];
  roadmap: RoadmapMilestone[];
}

export async function analyzeSkillGapAI(params: {
  targetRole: string;
  currentSkills: string[];
  resumeText?: string;
  jobDescription?: string;
}): Promise<SkillAnalysisAIResult> {
  const ai = getAiClient();
  const prompt = [
    `Evaluate a candidate's readiness for the target role: "${params.targetRole}".`,
    `Candidate's declared skills: ${params.currentSkills.length > 0 ? params.currentSkills.join(', ') : 'None provided'}.`,
    params.resumeText ? `Candidate resume/project notes:\n${params.resumeText}` : '',
    params.jobDescription ? `Target job description:\n${params.jobDescription}` : '',
    'Provide an honest, practical skill gap analysis tailored for university students and early-career engineers.',
    'Keep recommendations concrete (buildable portfolio artifacts, exact concepts to master) and return 4 weekly roadmap milestones.',
  ]
    .filter(Boolean)
    .join('\n\n');

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      systemInstruction:
        'You are an expert technical hiring manager and career coach. Be concise, accurate, and actionable. Return strictly valid JSON matching the requested schema.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          readinessScore: {
            type: Type.INTEGER,
            description: 'Integer 0 to 100 representing current role readiness.',
          },
          summary: {
            type: Type.STRING,
            description: '2-3 sentence executive summary of candidate strengths and biggest gap.',
          },
          matchedSkills: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          developingSkills: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          missingSkills: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          breakdown: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                skill: { type: Type.STRING },
                category: { type: Type.STRING, description: 'One of Core, Tooling, Architecture, Domain' },
                status: { type: Type.STRING, description: 'One of matched, developing, missing' },
                importance: { type: Type.STRING, description: 'One of High, Medium, Foundational' },
                recommendation: { type: Type.STRING },
              },
              required: ['skill', 'category', 'status', 'importance', 'recommendation'],
            },
          },
          roadmap: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                week: { type: Type.STRING },
                focus: { type: Type.STRING },
                deliverable: { type: Type.STRING },
                resourceHint: { type: Type.STRING },
              },
              required: ['week', 'focus', 'deliverable', 'resourceHint'],
            },
          },
        },
        required: [
          'readinessScore',
          'summary',
          'matchedSkills',
          'developingSkills',
          'missingSkills',
          'breakdown',
          'roadmap',
        ],
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  const parsed = JSON.parse(text) as SkillAnalysisAIResult;
  return {
    ...parsed,
    readinessScore: Math.max(0, Math.min(100, Math.round(Number(parsed.readinessScore) || 0))),
  };
}

export interface ResumeEnhanceAIResult {
  improvedSummary: string;
  enhancedBullets: string[];
  suggestedKeywords: string[];
  impactNotes: string;
}

export async function enhanceResumeAI(params: {
  targetRole: string;
  summary: string;
  bullets: string[];
  skills: string[];
}): Promise<ResumeEnhanceAIResult> {
  const ai = getAiClient();
  const prompt = [
    `Tailor this resume summary and experience/project bullets for the role: "${params.targetRole}".`,
    `Current summary: ${params.summary || '(empty)'}`,
    `Current skills: ${params.skills.join(', ') || '(none)'}`,
    `Draft bullets:\n${params.bullets.map((b, i) => `${i + 1}. ${b}`).join('\n')}`,
    'Rewrite each bullet using strong action verbs, technical specificity, and realistic measurable impact placeholders where metrics are missing (e.g. "[X]% latency reduction"). Keep the exact count of bullets.',
  ].join('\n\n');

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      systemInstruction:
        'You are an ATS and engineering resume specialist. Produce crisp, authentic resume bullets without fluff or buzzwords.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          improvedSummary: { type: Type.STRING },
          enhancedBullets: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          suggestedKeywords: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          impactNotes: { type: Type.STRING },
        },
        required: ['improvedSummary', 'enhancedBullets', 'suggestedKeywords', 'impactNotes'],
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  return JSON.parse(text) as ResumeEnhanceAIResult;
}

export interface InternshipMatchAIItem {
  internshipId: string;
  matchScore: number;
  fitSummary: string;
  matchedSkills: string[];
  missingSkills: string[];
  prepTip: string;
}

export async function matchInternshipsAI(params: {
  targetRole: string;
  skills: string[];
  experienceSummary: string;
  internships: InternshipListing[];
}): Promise<InternshipMatchAIItem[]> {
  const ai = getAiClient();
  const catalogSummary = params.internships.map((item) => ({
    id: item.id,
    title: item.title,
    company: item.company,
    track: item.track,
    requiredSkills: item.requiredSkills,
    preferredSkills: item.preferredSkills,
  }));

  const prompt = [
    `Rank and score these internships for a candidate targeting "${params.targetRole}".`,
    `Candidate skills: ${params.skills.join(', ') || 'None specified'}.`,
    `Candidate background: ${params.experienceSummary || 'University student seeking technical internship.'}`,
    `Internships catalog:\n${JSON.stringify(catalogSummary, null, 2)}`,
    'Score every internship from 0 to 100 based on realistic skill overlap and track alignment.',
  ].join('\n\n');

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      systemInstruction:
        'You are a university technical recruiting advisor. Provide calibrated match scores and concise, practical prep advice for each listing.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            internshipId: { type: Type.STRING },
            matchScore: { type: Type.INTEGER },
            fitSummary: { type: Type.STRING },
            matchedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            prepTip: { type: Type.STRING },
          },
          required: [
            'internshipId',
            'matchScore',
            'fitSummary',
            'matchedSkills',
            'missingSkills',
            'prepTip',
          ],
        },
      },
    },
  });

  const text = (response.text ?? '[]').trim();
  const items = JSON.parse(text) as InternshipMatchAIItem[];
  return items.map((item) => ({
    ...item,
    matchScore: Math.max(0, Math.min(100, Math.round(Number(item.matchScore) || 0))),
  }));
}

export interface CareerGuidanceAIResult {
  reply: string;
  actionItems: string[];
}

export async function careerGuidanceAI(params: {
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  userContext: {
    name: string;
    targetRole: string;
    skills: string[];
    university?: string;
  };
  mcpToolResults?: string;
}): Promise<CareerGuidanceAIResult> {
  const ai = getAiClient();
  const recentHistory = params.history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Candidate' : 'Advisor'}: ${m.content}`)
    .join('\n');

  const prompt = [
    `Candidate Profile: ${params.userContext.name}, Target Role: ${params.userContext.targetRole}, Skills: ${params.userContext.skills.join(', ') || 'Not listed'}${params.userContext.university ? `, University: ${params.userContext.university}` : ''}.`,
    params.mcpToolResults ? `Live MCP Server Context:\n${params.mcpToolResults}` : '',
    recentHistory ? `Recent Conversation:\n${recentHistory}` : '',
    `Candidate's new question: ${params.message}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      systemInstruction:
        'You are a pragmatic senior engineering career mentor inside CareerBridge MCP. Reference the candidate profile and live MCP tool results directly when helpful. Give clear, structured advice (concise paragraphs or bullets) and 3 concrete next action items.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: {
            type: Type.STRING,
            description: 'Clear, grounded mentorship response using markdown headings or concise bullets.',
          },
          actionItems: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '3 concrete next steps the candidate can take this week.',
          },
        },
        required: ['reply', 'actionItems'],
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  return JSON.parse(text) as CareerGuidanceAIResult;
}
