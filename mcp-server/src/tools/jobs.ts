import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import mongoose from "mongoose";
import { z } from "zod";
import { Job, User } from "../db.js";

export function registerJobTools(server: McpServer, userId: string) {
  server.registerTool(
    "search_jobs",
    {
      description: "Search active job listings by skill or keyword",
      inputSchema: {
        keyword: z.string().max(100).optional(),
        location: z.string().max(100).optional()
      }
    },
    async ({ keyword, location }) => {
      const query: Record<string, unknown> = { status: "open" };
      if (keyword) {
        query.$text = { $search: keyword };
      }
      if (location) {
        query.location = new RegExp(
          location.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
          "i"
        );
      }

      const jobs = await Job.find(query)
        .select(
          "title company description requiredSkills location jobType salaryMin salaryMax"
        )
        .limit(20)
        .lean();

      return {
        content: [{ type: "text", text: JSON.stringify(jobs) }]
      };
    }
  );

  server.registerTool(
    "analyze_skill_gap",
    {
      description:
        "Compare the user's skills against a job's required skills",
      inputSchema: {
        jobId: z.string()
      }
    },
    async ({ jobId }) => {
      if (!mongoose.isValidObjectId(jobId)) {
        return {
          isError: true,
          content: [{ type: "text", text: "Invalid job ID" }]
        };
      }

      const [user, job] = (await Promise.all([
        User.findById(userId).select("skills").lean(),
        Job.findOne({ _id: jobId, status: "open" })
          .select("title requiredSkills")
          .lean()
      ])) as [
        { skills?: string[] } | null,
        { title?: string; requiredSkills?: string[] } | null
      ];

      if (!user || !job) {
        return {
          isError: true,
          content: [{ type: "text", text: "User or active job not found" }]
        };
      }

      const normalize = (value: string) => value.trim().toLowerCase();
      const userSkills = new Set((user.skills || []).map(normalize));
      const required = job.requiredSkills || [];
      const matched = required.filter((skill) =>
        userSkills.has(normalize(skill))
      );
      const missing = required.filter(
        (skill) => !userSkills.has(normalize(skill))
      );
      const percentage = required.length
        ? Math.round((matched.length / required.length) * 100)
        : 0;

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              jobTitle: job.title,
              matchedSkills: matched,
              missingSkills: missing,
              matchPercentage: percentage
            })
          }
        ]
      };
    }
  );
}
