/**
 * Shared career analytics & matching helpers used by controllers.
 */
export function normalizeSkill(skill) {
  return String(skill || "").trim().toLowerCase();
}

export function computeSkillGap(userSkills = [], requiredSkills = []) {
  const userSet = new Set(userSkills.map(normalizeSkill).filter(Boolean));
  const uniqueRequired = [];
  const seen = new Set();

  for (const skill of requiredSkills) {
    const clean = String(skill || "").trim();
    const norm = normalizeSkill(clean);
    if (norm && !seen.has(norm)) {
      seen.add(norm);
      uniqueRequired.push(clean);
    }
  }

  const matchedSkills = uniqueRequired.filter((s) => userSet.has(normalizeSkill(s)));
  const missingSkills = uniqueRequired.filter((s) => !userSet.has(normalizeSkill(s)));
  const matchPercentage = uniqueRequired.length
    ? Math.round((matchedSkills.length / uniqueRequired.length) * 100)
    : 100;

  return {
    matchedSkills,
    missingSkills,
    matchPercentage
  };
}

export function buildLocalAssistantReply({ question, user, resumes, jobs, applications }) {
  const q = question.toLowerCase();
  const skills = user.skills || [];

  if (q.includes("resume")) {
    if (!resumes.length) {
      return "You don't have any saved resumes yet. Head over to the Resume Builder to create your first tailored resume!";
    }
    const list = resumes
      .map((r) => `- **${r.title}** (v${r.version}): ${r.skills?.slice(0, 6).join(", ") || "No skills listed"}`)
      .join("\n");
    return `Here are your saved resumes:\n${list}\n\nTip: Quantify your project achievements with metrics (e.g., latency reduced by 30%, 500+ users served) to stand out to recruiters.`;
  }

  if (q.includes("application") || q.includes("status")) {
    if (!applications.length) {
      return "You haven't submitted any job applications yet. Explore open roles in the Jobs section to apply!";
    }
    const list = applications
      .map((a) => `- **${a.job?.title || "Role"}** at ${a.job?.company || "Company"} — Status: \`${a.status}\``)
      .join("\n");
    return `Here is the current status of your applications:\n${list}`;
  }

  const rankedJobs = jobs
    .map((job) => ({
      job,
      gap: computeSkillGap(skills, job.requiredSkills || [])
    }))
    .sort((a, b) => b.gap.matchPercentage - a.gap.matchPercentage)
    .slice(0, 5);

  if (!rankedJobs.length) {
    return "No open jobs are currently listed in the database. Ask a recruiter to post opportunities, or update your profile skills so we can match you when roles arrive.";
  }

  const lines = rankedJobs.map(({ job, gap }) => {
    const missing = gap.missingSkills.length ? gap.missingSkills.join(", ") : "None";
    return `- **${job.title}** at ${job.company} (${job.jobType}, ${job.location || "Flexible"}) — **${gap.matchPercentage}% match** | Missing skills: ${missing}`;
  });

  return `Based on your profile skills (${skills.length ? skills.join(", ") : "none added yet"}), here are top matching opportunities:\n${lines.join("\n")}\n\n*(Local CareerBridge engine response — configure \`OPENAI_API_KEY\` and \`MCP_SERVER_URL\` for live OpenAI + MCP tool orchestration.)*`;
}
