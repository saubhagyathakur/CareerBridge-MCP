import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { Application } from "../db.js";

export function registerApplicationTools(server: McpServer, userId: string) {
  server.registerTool(
    "get_my_applications",
    {
      description: "Retrieve the authenticated user's job applications",
      inputSchema: {
        status: z
          .enum([
            "applied",
            "reviewing",
            "shortlisted",
            "interview",
            "rejected",
            "offered",
            "withdrawn"
          ])
          .optional()
      }
    },
    async ({ status }) => {
      const query: Record<string, unknown> = { user: userId };
      if (status) {
        query.status = status;
      }

      const applications = await Application.find(query)
        .populate("job", "title company location")
        .select("job status createdAt")
        .limit(100)
        .lean();

      return {
        content: [{ type: "text", text: JSON.stringify(applications) }]
      };
    }
  );
}
