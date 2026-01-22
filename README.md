# RepoMap

RepoMap is a structured repository indexing system that maps GitHub projects by category, purpose, and real-world use cases to enable fast recall and reuse. It transforms scattered repositories into a searchable knowledge map, where each repo is tagged by intent rather than memory.

## Features

- **Repo Indexing**: Paste GitHub URL to automatically fetch and analyze repository
- **AI Analysis**: Claude-powered analysis generates:
  - Predicted use cases (priority #1)
  - Problem type tags
  - Domain tags
  - Summary
- **Semantic Search**: Natural language search using Voyage AI embeddings + pgvector
- **Personal Collections**: Tag repos with personal tags for organization
- **MCP Integration**: Query your repo knowledge base from AI coding assistants
- **Telegram Bot**: Quick add/search via chat (optional)

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14 (App Router) |
| Styling | Tailwind CSS |
| Backend API | Next.js API Routes |
| Database | Supabase (PostgreSQL + pgvector) |
| Background Jobs | Cloudflare Workers |
| AI Analysis | Claude API (Haiku) |
| Embeddings | Voyage AI |
| MCP Server | @modelcontextprotocol/sdk |

## Quick Start

### 1. Clone and install

```bash
git clone <repo>
cd repomap
npm install
```

### 2. Setup environment

```bash
cp .env.example .env.local
# Edit .env.local with your API keys
```

### 3. Setup Supabase database

Run the migration in `supabase/migrations/001_initial_schema.sql` in your Supabase SQL editor.

### 4. Run development server

```bash
npm run dev
```

### 5. (Optional) Deploy Cloudflare Worker

```bash
cd worker && npm install && npx wrangler deploy
```

### 6. (Optional) Run MCP server

```bash
cd mcp-server && npm install && npm run dev
```

### 7. (Optional) Run Telegram bot

```bash
cd telegram-bot && npm install && npm run dev
```

## Environment Variables

```bash
# Supabase
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_KEY=eyJ...

# AI Services
ANTHROPIC_API_KEY=sk-ant-...
VOYAGE_API_KEY=voyage-...

# GitHub (optional, higher rate limits)
GITHUB_TOKEN=ghp_...

# Cloudflare Worker
CLOUDFLARE_WORKER_URL=https://repomap-analysis.xxx.workers.dev

# App Config
NEXT_PUBLIC_APP_URL=http://localhost:3000
MOCK_USER_ID=00000000-0000-0000-0000-000000000001
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/repos` | GET | List user's repos |
| `/api/repos` | POST | Add new repo |
| `/api/repos/:id` | GET | Get repo detail |
| `/api/repos/:id` | PATCH | Update personal tags |
| `/api/repos/:id` | DELETE | Remove from collection |
| `/api/search` | GET | Search repos |
| `/api/tags` | GET | List popular tags |
| `/api/health` | GET | Health check |

## Project Structure

```
repomap/
├── src/
│   ├── app/                 # Next.js App Router
│   │   ├── api/            # API routes
│   │   └── page.tsx        # Dashboard
│   ├── components/          # React components
│   ├── lib/                 # Utilities
│   │   ├── db/             # Database client
│   │   ├── github/         # GitHub API
│   │   └── ai/             # AI analysis
│   └── types/              # TypeScript types
├── worker/                  # Cloudflare Worker
├── mcp-server/             # MCP Server
├── telegram-bot/           # Telegram AI Agent
├── supabase/               # Database migrations
└── docs/                   # Documentation
```

## License

MIT
