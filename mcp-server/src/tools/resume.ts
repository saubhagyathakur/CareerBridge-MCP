import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Resume } from "../db.js";

export function registerResumeTools(server: McpServer, userId: string) {
  server.registerTool(
    "get_my_resume",
    {
      description: "Retrieve the authenticated user's saved resumes",
      inputSchema: {}
    },
    async () => {
      const resumes = await Resume.find({ user: userId })
        .select("title summary skills education experience projects version")
        .limit(10)
        .lean();

      return {
        content: [{ type: "text", text: JSON.stringify(resumes) }]
      };
    }
  );
}
