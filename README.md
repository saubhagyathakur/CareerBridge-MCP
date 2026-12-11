# CareerBridge MCP

**Tagline:** Connect Your Skills. Discover Opportunities. Build Your Future.

CareerBridge MCP is an AI-powered career development and recruitment platform built with the **MERN stack**, **OpenAI API**, and the **Model Context Protocol (MCP)**.

## Architecture

- `client/` — React + Vite frontend with Axios, React Router, and Lucide icons
- `server/` — Node.js + Express + MongoDB (Mongoose) REST API with JWT auth, Zod validation, and OpenAI Responses API + MCP integration
- `mcp-server/` — TypeScript MCP server using `@modelcontextprotocol/sdk` over Streamable HTTP

## Quick Start

### 1. Environment Variables

Copy `.env.example` to `.env` in both `server/` and `mcp-server/` and fill in your MongoDB URI, JWT secret, and OpenAI API key.
Create `client/.env` (or use the default `http://localhost:5000/api`):

```env
VITE_API_URL=http://localhost:5000/api
```

### 2. Run Locally (3 Terminals)

**Terminal 1 — Backend (`http://localhost:5000`)**
```bash
cd server
npm run dev
```

**Terminal 2 — Frontend (`http://localhost:5173`)**
```bash
cd client
npm run dev
```

**Terminal 3 — MCP Server (`http://localhost:5001`)**
```bash
cd mcp-server
npm run dev
```

## MCP Tools

- `get_my_profile` — Read authenticated user's career profile
- `get_my_resume` — Read saved resumes
- `search_jobs` — Search active job listings
- `get_my_applications` — View job applications
- `analyze_skill_gap` — Compare user skills against job requirements
- `get_career_summary` — Generate an overview from real profile, resume, and application data
