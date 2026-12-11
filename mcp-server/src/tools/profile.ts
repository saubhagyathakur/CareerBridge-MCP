import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { User, Resume, Job, Application } from "../db.js";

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
      description: "Generate a career overview from the user's real profile, resumes, applications, and open jobs",
      inputSchema: {}
    },
    async () => {
      const [profile, resumeCount, applicationCount, openJobCount] = await Promise.all([
        User.findById(userId).select("name skills location education").lean(),
        Resume.countDocuments({ user: userId }),
        Application.countDocuments({ user: userId }),
        Job.countDocuments({ status: "open" })
      ]);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              profile,
              stats: {
                savedResumes: resumeCount,
                submittedApplications: applicationCount,
                openJobsAvailable: openJobCount
              }
            })
          }
        ]
      };
    }
  );
}
