import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Application, Resume, User } from "../db.js";

export function registerProfileTools(server: McpServer, userId: string) {
  server.registerTool(
    "get_my_profile",
    {
      description: "Get the authenticated user's career profile",
      inputSchema: {}
    },
    async () => {
      const profile = await User.findById(userId)
        .select("name email skills education experience location bio")
        .lean();
      return {
        content: [{ type: "text", text: JSON.stringify(profile) }]
      };
    }
  );

  server.registerTool(
    "get_career_summary",
    {
      description:
        "Generate a career overview from the user's real profile, resumes, and applications",
      inputSchema: {}
    },
    async () => {
      const [profile, resumeCount, applications] = await Promise.all([
        User.findById(userId)
          .select("name skills education experience location")
          .lean(),
        Resume.countDocuments({ user: userId }),
        Application.find({ user: userId }).select("status").lean()
      ]);

      const statusCounts: Record<string, number> = {};
      for (const app of applications as Array<{ status?: string }>) {
        const key = app.status || "applied";
        statusCounts[key] = (statusCounts[key] || 0) + 1;
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              profile,
              resumeCount,
              totalApplications: applications.length,
              applicationStatusBreakdown: statusCounts
            })
          }
        ]
      };
    }
  );
}
