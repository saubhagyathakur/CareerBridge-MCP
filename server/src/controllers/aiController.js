import OpenAI from "openai";
import Job from "../models/Job.js";
import Resume from "../models/Resume.js";
import Application from "../models/Application.js";
import { buildLocalAssistantReply } from "../services/careerService.js";

function getOpenAIClient() {
  const key = process.env.OPENAI_API_KEY;
  if (!key || key === "your_openai_api_key") {
    return null;
  }
  return new OpenAI({ apiKey: key });
}

export async function careerAssistant(req, res) {
  try {
    const { question } = req.body;
    if (typeof question !== "string" || !question.trim() || question.length > 2000) {
      return res.status(400).json({ message: "Enter a valid question" });
    }

    const token = req.headers.authorization?.slice(7);
    if (!token) {
      return res.status(401).json({ message: "Login required" });
    }

    const openai = getOpenAIClient();
    const mcpUrl = process.env.MCP_SERVER_URL;
    const hasRemoteMcp =
      openai && mcpUrl && !mcpUrl.includes("your-secure-mcp-domain.com");

    if (hasRemoteMcp) {
      const response = await openai.responses.create({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        instructions: `
You are CareerBridge AI, a professional career assistant.
Help students with:
- Job search
- Resume improvement
- Skill gap analysis
- Interview preparation
- Career planning
Use CareerBridge MCP tools for actual user data.
Never invent jobs, resumes or applications.
Explain when information is unavailable.
Do not claim that an application has been submitted unless an authorized application operation confirms it.
        `,
        input: question,
        tools: [
          {
            type: "mcp",
            server_label: "careerbridge",
            server_description: "Secure career profile, job search and application tools",
            server_url: mcpUrl,
            authorization: token,
            require_approval: "never",
            allowed_tools: [
              "get_my_profile",
              "get_my_resume",
              "search_jobs",
              "get_my_applications",
              "analyze_skill_gap",
              "get_career_summary"
            ]
          }
        ]
      });

      return res.json({ answer: response.output_text, mode: "openai-mcp" });
    }

    // Graceful local fallback using real MongoDB records when OpenAI / remote MCP tunnel is not configured
    const [resumes, jobs, applications] = await Promise.all([
      Resume.find({ user: req.user._id }).limit(10).lean(),
      Job.find({ status: "open" }).limit(20).lean(),
      Application.find({ user: req.user._id }).populate("job", "title company").limit(20).lean()
    ]);

    const answer = buildLocalAssistantReply({
      question,
      user: req.user,
      resumes,
      jobs,
      applications
    });

    res.json({ answer, mode: "local-fallback" });
  } catch (error) {
    console.error("CareerBridge AI:", error.message);
    res.status(500).json({ message: "Career assistant is temporarily unavailable" });
  }
}

export async function improveResume(req, res) {
  try {
    const { summary, targetRole, skills = [] } = req.body;
    const openai = getOpenAIClient();

    if (openai) {
      const response = await openai.responses.create({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        instructions: "You are an expert technical resume writer. Rewrite the candidate summary concisely with strong action verbs and measurable impact.",
        input: `Target role: ${targetRole || "Software Developer"}\nSkills: ${skills.join(", ")}\nCurrent summary: ${summary || "None provided"}`
      });
      return res.json({ improvedSummary: response.output_text });
    }

    const skillList = skills.length ? skills.slice(0, 6).join(", ") : "modern web technologies";
    res.json({
      improvedSummary: `Results-driven ${targetRole || "Software Developer"} skilled in ${skillList}, focused on building scalable applications, writing clean maintainable code, and delivering measurable user impact.`
    });
  } catch {
    res.status(500).json({ message: "Could not generate resume improvement" });
  }
}

export async function interviewCoach(req, res) {
  try {
    const { role, skills = [], answer, question } = req.body;
    if (!role && !question) {
      return res.status(400).json({ message: "Provide a target role or question" });
    }

    const openai = getOpenAIClient();
    if (openai) {
      const prompt = answer
        ? `Evaluate this interview answer for a ${role || "Software"} role.\nQuestion: ${question}\nCandidate Answer: ${answer}\nProvide constructive feedback, strengths, and a stronger sample answer.`
        : `Generate 5 realistic technical and behavioral interview questions for a ${role} role focusing on: ${skills.join(", ") || "core problem solving"}.`;

      const response = await openai.responses.create({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        instructions: "You are an experienced technical interviewer and career coach.",
        input: prompt
      });
      return res.json({ result: response.output_text });
    }

    if (answer) {
      return res.json({
        result: `Feedback on your answer:\n- Strengths: Clear intent and direct response to "${question}".\n- Suggestion: Structure your answer using the STAR method (Situation, Task, Action, Result) and include a concrete metric or architectural trade-off.`
      });
    }

    const topSkills = skills.length ? skills.slice(0, 3).join(", ") : "your primary stack";
    res.json({
      result: [
        `1. Walk me through a challenging project you built using ${topSkills} for a ${role} role.`,
        `2. How do you design APIs and data models to stay maintainable as requirements grow?`,
        `3. Describe a bug that was hard to reproduce—how did you isolate and fix it?`,
        `4. How do you ensure authentication, input validation, and least-privilege access in your apps?`,
        `5. Tell me about a time you received critical feedback and how you applied it.`
      ].join("\n")
    });
  } catch {
    res.status(500).json({ message: "Interview coach is temporarily unavailable" });
  }
}
