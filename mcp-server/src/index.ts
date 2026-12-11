import "dotenv/config";
import express from "express";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { connectDB } from "./db.js";
import { authenticateMcpRequest } from "./auth.js";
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
    const authResult = await authenticateMcpRequest(req.headers.authorization);
    if (!authResult.user) {
      return res.status(authResult.status || 401).json({ error: authResult.error });
    }

    const server = createServer(authResult.user.id);
    transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error("MCP error:", error);
    if (!res.headersSent) {
      res.status(401).json({ error: "MCP authentication or request failed" });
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
