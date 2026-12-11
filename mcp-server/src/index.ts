import "dotenv/config";
import express from "express";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { connectDB } from "./db.js";
import { AuthError, authenticateBearerToken } from "./auth.js";
import { registerProfileTools } from "./tools/profile.js";
import { registerJobTools } from "./tools/jobs.js";
import { registerResumeTools } from "./tools/resume.js";
import { registerApplicationTools } from "./tools/applications.js";

const app = express();
app.use(express.json());

function createServer(userId: string) {
  const server = new McpServer({
    name: "careerbridge-mcp",
    version: "1.0.0"
  });

  registerProfileTools(server, userId);
  registerJobTools(server, userId);
  registerResumeTools(server, userId);
  registerApplicationTools(server, userId);

  return server;
}

app.post("/mcp", async (req, res) => {
  let transport: StreamableHTTPServerTransport | undefined;
  try {
    await connectDB();
    const { userId } = await authenticateBearerToken(req.headers.authorization);
    const server = createServer(userId);
    transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error("MCP error:", error);
    if (!res.headersSent) {
      const status = error instanceof AuthError ? error.status : 401;
      const message =
        error instanceof Error
          ? error.message
          : "MCP authentication or request failed";
      res.status(status).json({ error: message });
    }
  } finally {
    if (transport) {
      await transport.close();
    }
  }
});

app.get("/mcp", (_req, res) => {
  res.status(405).send("Method not allowed");
});

app.delete("/mcp", (_req, res) => {
  res.status(405).send("Method not allowed");
});

const PORT = process.env.PORT || 5001;
await connectDB();
app.listen(PORT, () => {
  console.log(`CareerBridge MCP running on ${PORT}`);
});
