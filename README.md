# CareerBridge MCP

> **Connect Your Skills. Discover Opportunities. Build Your Future.**

CareerBridge MCP is a full-stack AI-powered career development and recruitment platform built with the **MERN stack**, **OpenAI API**, and the **Model Context Protocol (MCP)**.

## Project Structure

```
careerbridge-mcp/
├── client/       # React + Vite + Tailwind CSS frontend (port 5173)
├── server/       # Node.js + Express + MongoDB + OpenAI backend (port 5000)
└── mcp-server/   # TypeScript MCP Server using Streamable HTTP (port 5001)
```

## Quick Start

### 1. Configure Environment Variables

Copy `.env.example` to `.env` in `server/` and `mcp-server/` (and check `client/.env`):

```powershell
Copy-Item server\.env.example server\.env
Copy-Item mcp-server\.env.example mcp-server\.env
```

Ensure `MONGO_URI` and `JWT_SECRET` match between `server/.env` and `mcp-server/.env`.

### 2. Optional: Seed Demo Data

```powershell
cd server
node src/seed.js
```

Demo accounts (password: `CareerBridge@2026`):
- Student: `student@example.com`
- Recruiter: `recruiter@example.com`
- Admin: `admin@example.com`

### 3. Run All 3 Services

Terminal 1 (Express Backend):
```powershell
cd server
npm run dev
```

Terminal 2 (React Frontend):
```powershell
cd client
npm run dev
```

Terminal 3 (MCP Server):
```powershell
cd mcp-server
npm run dev
```

## MCP Tools Exposed (`/mcp`)

- `get_my_profile`
- `get_my_resume`
- `search_jobs`
- `get_my_applications`
- `analyze_skill_gap`
- `get_career_summary`
