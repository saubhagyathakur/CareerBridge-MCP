import OpenAI from "openai";

function getOpenAIClient() {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured");
  }
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

export async function careerAssistant(req, res) {
  try {
    const { question } = req.body;
    if (
      typeof question !== "string" ||
      !question.trim() ||
      question.length > 2000
    ) {
      return res.status(400).json({ message: "Enter a valid question" });
    }

    const token = req.headers.authorization?.slice(7);
    if (!token) {
      return res.status(401).json({ message: "Login required" });
    }

    const openai = getOpenAIClient();
    const tools = process.env.MCP_SERVER_URL
      ? [
          {
            type: "mcp",
            server_label: "careerbridge",
            server_description:
              "Secure career profile, job search and application tools",
            server_url: process.env.MCP_SERVER_URL,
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
      : [];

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
      tools
    });

    res.json({ answer: response.output_text });
  } catch (error) {
    console.error("CareerBridge AI:", error.message);
    res
      .status(500)
      .json({ message: "Career assistant is temporarily unavailable" });
  }
}

export async function interviewCoach(req, res) {
  try {
    const { role, skills = [], level = "entry-level", answer } = req.body;
    if (!role || typeof role !== "string") {
      return res.status(400).json({ message: "Target role is required" });
    }

    const openai = getOpenAIClient();
    const prompt = answer
      ? `Evaluate this ${level} candidate answer for a ${role} interview and provide constructive feedback, a score out of 10, and an improved sample response:\n\nAnswer: ${answer}`
      : `Generate 5 realistic technical and behavioral interview questions for a ${level} ${role} candidate with skills: ${skills.join(", ") || "general software development"}. Include brief tips for what interviewers look for.`;

    const response = await openai.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      instructions:
        "You are CareerBridge Interview Coach. Provide clear, actionable, structured interview preparation.",
      input: prompt
    });

    res.json({ feedback: response.output_text });
  } catch (error) {
    console.error("Interview Coach:", error.message);
    res
      .status(500)
      .json({ message: "Interview coach is temporarily unavailable" });
  }
}
