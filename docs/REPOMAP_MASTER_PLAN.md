# REPOMAP - MVP MASTER PLAN

> **Version**: 1.0 Final  
> **Last Updated**: January 2026  
> **Status**: ✅ Ready for Implementation  
> **Target**: Claude Code Implementation

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Problem Statement](#2-problem-statement)
3. [Solution Overview](#3-solution-overview)
4. [Target Users](#4-target-users)
5. [MVP Feature Specification](#5-mvp-feature-specification)
6. [Technical Architecture](#6-technical-architecture)
7. [Data Models](#7-data-models)
8. [API Specification](#8-api-specification)
9. [User Flows & Sequence Diagrams](#9-user-flows--sequence-diagrams)
10. [UI/UX Wireframes](#10-uiux-wireframes)
11. [AI Analysis Specification](#11-ai-analysis-specification)
12. [MCP Integration](#12-mcp-integration)
13. [Telegram Bot Specification](#13-telegram-bot-specification)
14. [Infrastructure & Deployment](#14-infrastructure--deployment)
15. [Implementation Phases](#15-implementation-phases)
16. [File Structure](#16-file-structure)
17. [Environment Variables](#17-environment-variables)
18. [Testing Strategy](#18-testing-strategy)

---

## 1. Executive Summary

**RepoMap** is a decision recall system for software reuse. It transforms scattered GitHub repositories into a searchable knowledge map where each repo is tagged by intent rather than memory.

**Core Value Proposition**: Given a use case, instantly find which code you've already discovered that solves this problem.

**MVP Goal**: A personal tool to index GitHub repos with AI-generated tags, enabling semantic search by use case, with MCP support for code agents.

**Target Timeline**: 4-5 weeks (part-time) or 2-3 weeks (full-time)

**Budget**: < $15/month

---

## 2. Problem Statement

### The Pain

Developers bookmark hundreds of GitHub repositories but cannot recall them when needed because:

1. **GitHub Stars are contextless** - No way to remember WHY you starred something
2. **Tags are limited** - GitHub topics are sparse, no relationships between concepts
3. **Search is name-based** - Cannot search by use case or problem type
4. **Code agents have no memory** - AI assistants cannot access your curated repo knowledge

### Real Scenarios

- "I know I found a good auth library with OAuth support... where was it?"
- "What was that CLI tool for database migrations?"
- "I need a React component library with good accessibility... didn't I star something?"

---

## 3. Solution Overview

### What RepoMap Does

1. **Index**: User pastes GitHub URL → System fetches and analyzes repo
2. **Analyze**: AI extracts problem solved, domain, problem type, predicted use cases
3. **Tag**: Multi-dimensional tagging with open taxonomy (AI-generated, normalizes over time)
4. **Search**: Semantic search by natural language, tags, or repo name
5. **Expose**: MCP endpoint for code agents to query the knowledge base

### Key Differentiators

| Feature | GitHub Stars | RepoMap |
|---------|--------------|---------|
| Context | None | AI-generated problem/use case |
| Tags | Limited topics | Open taxonomy, multi-dimensional |
| Search | Name/description | Semantic, use-case based |
| Relationships | None | Tag clustering, similar repos |
| Agent Access | None | MCP integration |
| Ownership | Global stars | Personal collections |

### Tag Priority (Highest → Lowest)

| Priority | Tag Type | Purpose | Example |
|----------|----------|---------|---------|
| **#1** | **Predicted Use Cases** | "Khi nào tôi cần xài cái này?" | `building-chat-ui`, `user-authentication`, `pdf-generation` |
| #2 | Problem Type | Loại vấn đề đang giải quyết | `authentication`, `file-upload`, `state-management` |
| #3 | Domain | Lĩnh vực/area | `ai`, `devtools`, `web-framework` |
| #4 | Personal Tags | User's own organization | `daily-driver`, `reference`, `try-later` |

**Tại sao Use Cases quan trọng nhất?**
- Users không nhớ tên repo, nhớ lúc nào cần xài
- Search query thường là: "cần tool để làm X" → match với use cases
- Recall pattern: Situation → Use case → Repo

---

## 4. Target Users

### Primary Persona: The Pragmatic Developer

- Stars 10-20 repos per month
- Frequently thinks "I've seen this solved before"
- Uses AI coding assistants daily
- Values efficiency over perfection

### Secondary Persona: The AI-Augmented Coder

- Heavy AI assistant user (Claude Code, Cursor, Copilot)
- Wants to feed context to AI
- Builds internal tooling

---

## 5. MVP Feature Specification

### Feature Priority Matrix

| Priority | Feature | Description | Effort |
|----------|---------|-------------|--------|
| **P0** | Repo Input | Paste GitHub URL → Auto-fetch | S |
| **P0** | GitHub Fetch | README, languages, stars, topics | S |
| **P0** | AI Analysis | Generate tags and summary | M |
| **P0** | Basic Storage | Save to database | S |
| **P0** | List View | Display indexed repos | S |
| **P0** | Basic Search | By repo name, exact tag match | S |
| **P1** | Semantic Search | Natural language → relevant repos | M |
| **P1** | User Tags | Personal tags overlay | S |
| **P1** | Repo Detail | View/edit tags and notes | S |
| **P1** | Tag Cloud | Popular tags display | S |
| **P2** | MCP Server | Search API for code agents | M |
| **P2** | Telegram Bot | Quick add via chat | M |
| **P2** | Public View | See others' indexed repos | S |

### MVP Scope Boundaries

**In Scope**:
- Single URL input (paste one link)
- GitHub public repos only
- AI-generated open taxonomy
- Hardcoded mock_user (defer auth)
- Basic responsive web UI
- PostgreSQL with pgvector

**Out of Scope (Deferred)**:
- Bulk import
- Private repo support
- User authentication (OAuth)
- Advanced analytics
- Mobile app
- Browser extension

---

## 6. Technical Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                              REPOMAP SYSTEM                             │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│   ┌─────────────┐     ┌─────────────┐     ┌─────────────┐              │
│   │   Web App   │     │   Telegram  │     │ Code Agent  │              │
│   │  (Next.js)  │     │  AI Agent   │     │  (Claude)   │              │
│   └──────┬──────┘     └──────┬──────┘     └──────┬──────┘              │
│          │                   │                   │                      │
│          ▼                   ▼                   ▼                      │
│   ┌─────────────────────────────────────────────────────┐              │
│   │                    API Layer                         │              │
│   │              (Next.js API Routes)                    │              │
│   │  • CRUD repos, Search (fast, sync)                  │              │
│   │  • Trigger analysis (async → Worker)                │              │
│   └─────────────────────────┬───────────────────────────┘              │
│                             │                                           │
│          ┌──────────────────┼──────────────────┐                       │
│          ▼                  ▼                  ▼                        │
│   ┌─────────────┐    ┌─────────────┐    ┌─────────────┐               │
│   │   GitHub    │    │  Supabase   │    │ Cloudflare  │               │
│   │    API      │    │ (PostgreSQL │    │   Worker    │               │
│   │             │    │ + pgvector) │    │ (Analysis)  │               │
│   └─────────────┘    └─────────────┘    └──────┬──────┘               │
│                                                 │                       │
│                                                 ▼                       │
│                                          ┌─────────────┐               │
│                                          │ Claude API  │               │
│                                          │ Voyage API  │               │
│                                          └─────────────┘               │
│                                                                         │
│   ┌─────────────────────────────────────────────────────┐              │
│   │                   MCP Server                         │              │
│   └─────────────────────────────────────────────────────┘              │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

### Add Repo Flow (Background Analysis)

```
POST /api/repos {github_url}
         │
         ▼
┌─────────────────────────┐
│ Repo exists in DB?      │
└───────────┬─────────────┘
            │
  ┌─────────┴─────────┐
  ▼                   ▼
EXISTS            NOT EXISTS
  │                   │
  ▼                   ▼
Add to user's    Fetch GitHub metadata (fast, < 1s)
tags, return           │
immediately            ▼
                 Save to DB with status=PENDING
                       │
                       ▼
                 Return to user (< 2s total)
                 {repo, status: "analyzing"}
                       │
                       ▼ (async, fire-and-forget)
                 ┌─────────────────────────────┐
                 │    Cloudflare Worker        │
                 │    (Workers Unbound)        │
                 │                             │
                 │  1. Fetch full README       │
                 │  2. Call Claude (analyze)   │ ◄── 5-15s
                 │  3. Call Voyage (embedding) │
                 │  4. Update DB               │
                 │  5. Set status=READY        │
                 └─────────────────────────────┘
```

### Repo Analysis Status

```typescript
enum RepoStatus {
  PENDING = 'pending',     // Just added, waiting
  ANALYZING = 'analyzing', // Worker processing
  READY = 'ready',         // Analysis complete
  FAILED = 'failed'        // Will retry
}
```

### Technology Stack

| Layer | Technology | Rationale |
|-------|------------|-----------|
| **Frontend** | Next.js 14 (App Router) | Vercel free tier, SSR |
| **Styling** | Tailwind CSS | Rapid UI |
| **Backend API** | Next.js API Routes | Single deployment |
| **Database** | Supabase (PostgreSQL) | Free tier, pgvector |
| **Vector Search** | pgvector | Semantic search |
| **Background Jobs** | Cloudflare Workers Unbound | Free, async analysis |
| **AI Analysis** | Claude API (Haiku) | Cost-effective |
| **Embeddings** | Voyage AI | Free tier |
| **Hosting** | Vercel | Free hobby tier |
| **Telegram** | Grammy.js + Claude | AI Agent |
| **MCP** | @modelcontextprotocol/sdk | Code agent |

### Cost Analysis (Monthly)

| Service | Free Tier | Expected Usage | Cost |
|---------|-----------|----------------|------|
| Vercel | 100GB bandwidth | < 10GB | $0 |
| Supabase | 500MB DB | < 100MB | $0 |
| Cloudflare Workers | 400k req/day | ~1000/mo | $0 |
| Claude API (Haiku) | Pay-per-use | ~1000 repos | ~$5-10 |
| Voyage AI | 50M tokens | ~500K tokens | $0 |
| **Total** | | | **< $15/month** |

### Cloudflare Worker Implementation

```typescript
// worker/src/index.ts (Workers Unbound - 30s+ runtime)

export interface Env {
  ANTHROPIC_API_KEY: string;
  VOYAGE_API_KEY: string;
  SUPABASE_URL: string;
  SUPABASE_SERVICE_KEY: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const { repo_id } = await request.json();
    
    // Process in background (non-blocking for caller)
    await analyzeRepo(repo_id, env);
    
    return new Response(JSON.stringify({ success: true }));
  }
};

async function analyzeRepo(repoId: string, env: Env) {
  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY);
  
  // 1. Get repo
  const { data: repo } = await supabase
    .from('repos')
    .select('*')
    .eq('id', repoId)
    .single();
  
  if (!repo) return;
  
  // 2. Update status
  await supabase.from('repos')
    .update({ analysis_status: 'analyzing' })
    .eq('id', repoId);
  
  try {
    // 3. Fetch README
    const readme = await fetchReadme(repo.owner, repo.name);
    
    // 4. Analyze with Claude
    const analysis = await analyzeWithClaude(repo, readme, env);
    
    // 5. Generate embedding (use cases weighted)
    const embedding = await generateEmbedding(analysis, env);
    
    // 6. Update DB
    await supabase.from('repos')
      .update({
        readme_content: readme,
        ai_problem_solved: analysis.problem_solved,
        ai_predicted_usecases: analysis.predicted_usecases,
        ai_problem_type_tags: analysis.problem_type_tags,
        ai_domain_tags: analysis.domain_tags,
        ai_summary: analysis.summary,
        embedding,
        analysis_status: 'ready'
      })
      .eq('id', repoId);
      
  } catch (error) {
    await supabase.from('repos')
      .update({ analysis_status: 'failed', analysis_error: String(error) })
      .eq('id', repoId);
  }
}
```

### API Trigger to Worker

```typescript
// app/api/repos/route.ts

export async function POST(request: Request) {
  const { github_url } = await request.json();
  
  // Check existing
  const existing = await getRepoByUrl(github_url);
  if (existing) {
    await addToUserTags(MOCK_USER_ID, existing.id);
    return Response.json(existing);
  }
  
  // Fetch basic metadata (fast)
  const githubData = await fetchGitHubBasic(github_url);
  
  // Save with PENDING status
  const repo = await createRepo({
    ...githubData,
    analysis_status: 'pending'
  });
  
  await addToUserTags(MOCK_USER_ID, repo.id);
  
  // Trigger worker (fire-and-forget)
  fetch(process.env.WORKER_URL!, {
    method: 'POST',
    body: JSON.stringify({ repo_id: repo.id })
  }).catch(console.error);
  
  return Response.json({
    ...repo,
    message: 'Repo added! Analysis in progress...'
  }, { status: 201 });
}
```

### Frontend: Poll Status

```typescript
// Poll until analysis complete
useEffect(() => {
  if (repo.analysis_status !== 'ready') {
    const interval = setInterval(async () => {
      const updated = await fetchRepo(repo.id);
      if (updated.analysis_status === 'ready') {
        setRepo(updated);
        clearInterval(interval);
      }
    }, 3000);
    return () => clearInterval(interval);
  }
}, [repo.analysis_status]);
```

---

## 7. Data Models

### Collection = Personal Tag

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    SIMPLIFIED MODEL                                     │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  Collection CHÍNH LÀ Personal Tag                                      │
│                                                                         │
│  User A's tags:                                                        │
│  ├── #my-auth-tools      → [next-auth, lucia, clerk]                  │
│  ├── #ai-coding          → [claude-code, cursor, copilot-x]           │
│  ├── #try-later          → [repo1, repo2, repo3]                      │
│  └── #daily-driver       → [vercel-ai, shadcn-ui]                     │
│                                                                         │
│  Mỗi repo có:                                                          │
│  • AI tags (shared): use cases, problem type, domain                   │
│  • Personal tags (per user): bất kỳ tag nào user muốn                 │
│                                                                         │
│  "Collection" = filter repos by personal tag                           │
│  Không cần table riêng cho collection!                                 │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

### Database Schema

```sql
-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Repos table: shared repo metadata + AI analysis
-- Một repo chỉ tồn tại 1 record, được share giữa tất cả users
CREATE TABLE repos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- GitHub metadata
    github_url TEXT UNIQUE NOT NULL,
    github_id BIGINT,
    owner TEXT NOT NULL,
    name TEXT NOT NULL,
    full_name TEXT NOT NULL,
    description TEXT,
    readme_content TEXT,
    languages JSONB DEFAULT '{}',
    stars_count INTEGER DEFAULT 0,
    forks_count INTEGER DEFAULT 0,
    github_topics TEXT[] DEFAULT '{}',
    default_branch TEXT DEFAULT 'main',
    homepage_url TEXT,
    license TEXT,
    
    -- AI-generated analysis (shared across all users)
    ai_problem_solved TEXT,
    ai_predicted_usecases TEXT[] DEFAULT '{}',  -- #1 PRIORITY
    ai_problem_type_tags TEXT[] DEFAULT '{}',   -- #2 priority
    ai_domain_tags TEXT[] DEFAULT '{}',         -- #3 priority
    ai_summary TEXT,
    ai_analysis_raw JSONB,
    
    -- Vector embedding for semantic search
    embedding vector(1536),
    
    -- Analysis status (for background job)
    analysis_status TEXT DEFAULT 'pending' 
        CHECK (analysis_status IN ('pending', 'analyzing', 'ready', 'failed')),
    analysis_error TEXT,  -- Error message if failed
    
    -- Metadata
    first_indexed_by UUID,
    first_indexed_at TIMESTAMPTZ DEFAULT NOW(),
    last_synced_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User's personal tags for repos
-- Đây là nơi user thêm repo vào "collection" của mình thông qua personal tags
CREATE TABLE user_repo_tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    repo_id UUID NOT NULL REFERENCES repos(id) ON DELETE CASCADE,
    
    -- Personal tags = Collections
    -- VD: ["my-auth-tools", "daily-driver", "try-later"]
    personal_tags TEXT[] DEFAULT '{}',
    
    -- Optional: user's own use cases (supplement AI's)
    personal_usecases TEXT[] DEFAULT '{}',
    
    -- Notes
    notes TEXT,
    
    -- Quick access
    is_favorite BOOLEAN DEFAULT FALSE,
    
    -- Visibility: default public (others can see), user can hide
    is_private BOOLEAN DEFAULT FALSE,
    
    added_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(user_id, repo_id)
);

-- Indexes
CREATE INDEX idx_repos_github_url ON repos(github_url);
CREATE INDEX idx_repos_full_name ON repos(full_name);
CREATE INDEX idx_repos_stars ON repos(stars_count DESC);
CREATE INDEX idx_repos_usecases ON repos USING GIN(ai_predicted_usecases);
CREATE INDEX idx_repos_problem_tags ON repos USING GIN(ai_problem_type_tags);
CREATE INDEX idx_repos_domain_tags ON repos USING GIN(ai_domain_tags);
CREATE INDEX idx_repos_embedding ON repos USING ivfflat(embedding vector_cosine_ops) WITH (lists = 100);

CREATE INDEX idx_user_repo_tags_user ON user_repo_tags(user_id);
CREATE INDEX idx_user_repo_tags_repo ON user_repo_tags(repo_id);
CREATE INDEX idx_user_repo_tags_added ON user_repo_tags(user_id, added_at DESC);
CREATE INDEX idx_user_repo_tags_personal ON user_repo_tags USING GIN(personal_tags);
CREATE INDEX idx_user_repo_tags_favorites ON user_repo_tags(user_id) WHERE is_favorite = TRUE;

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER repos_updated_at BEFORE UPDATE ON repos
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER user_repo_tags_updated_at BEFORE UPDATE ON user_repo_tags
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Get user's repos (their "collection")
CREATE OR REPLACE FUNCTION get_user_repos(
    for_user_id UUID,
    filter_tag TEXT DEFAULT NULL,  -- Filter by personal tag (= collection)
    page_limit INT DEFAULT 20,
    page_offset INT DEFAULT 0
)
RETURNS TABLE (
    id UUID,
    full_name TEXT,
    description TEXT,
    stars_count INT,
    ai_predicted_usecases TEXT[],
    ai_problem_type_tags TEXT[],
    ai_domain_tags TEXT[],
    personal_tags TEXT[],
    personal_usecases TEXT[],
    notes TEXT,
    is_favorite BOOLEAN,
    added_at TIMESTAMPTZ
)
LANGUAGE plpgsql AS $$
BEGIN
    RETURN QUERY
    SELECT
        r.id, r.full_name, r.description, r.stars_count,
        r.ai_predicted_usecases, r.ai_problem_type_tags, r.ai_domain_tags,
        urt.personal_tags, urt.personal_usecases, urt.notes,
        urt.is_favorite, urt.added_at
    FROM user_repo_tags urt
    JOIN repos r ON r.id = urt.repo_id
    WHERE urt.user_id = for_user_id
      AND (filter_tag IS NULL OR filter_tag = ANY(urt.personal_tags))
    ORDER BY urt.added_at DESC
    LIMIT page_limit OFFSET page_offset;
END;
$$;

-- Semantic search within user's collection
CREATE OR REPLACE FUNCTION search_user_repos(
    query_embedding vector(1536),
    for_user_id UUID,
    match_threshold FLOAT DEFAULT 0.5,
    match_count INT DEFAULT 10
)
RETURNS TABLE (
    id UUID,
    full_name TEXT,
    description TEXT,
    stars_count INT,
    ai_predicted_usecases TEXT[],
    personal_tags TEXT[],
    similarity FLOAT
)
LANGUAGE plpgsql AS $$
BEGIN
    RETURN QUERY
    SELECT
        r.id, r.full_name, r.description, r.stars_count,
        r.ai_predicted_usecases, urt.personal_tags,
        1 - (r.embedding <=> query_embedding) AS similarity
    FROM repos r
    JOIN user_repo_tags urt ON urt.repo_id = r.id AND urt.user_id = for_user_id
    WHERE 1 - (r.embedding <=> query_embedding) > match_threshold
    ORDER BY r.embedding <=> query_embedding
    LIMIT match_count;
END;
$$;

-- Get user's personal tags (= list collections)
CREATE OR REPLACE FUNCTION get_user_tags(for_user_id UUID)
RETURNS TABLE (tag_name TEXT, repo_count BIGINT)
LANGUAGE sql AS $$
    SELECT unnest(personal_tags) AS tag_name, COUNT(*) AS repo_count
    FROM user_repo_tags
    WHERE user_id = for_user_id
    GROUP BY tag_name
    ORDER BY repo_count DESC;
$$;
```

### TypeScript Types

```typescript
// types/index.ts

// Analysis status for background processing
type AnalysisStatus = 'pending' | 'analyzing' | 'ready' | 'failed';

export interface Repo {
  id: string;
  
  // GitHub metadata
  github_url: string;
  github_id: number | null;
  owner: string;
  name: string;
  full_name: string;
  description: string | null;
  readme_content: string | null;
  languages: Record<string, number>;
  stars_count: number;
  forks_count: number;
  github_topics: string[];
  default_branch: string;
  homepage_url: string | null;
  license: string | null;
  
  // AI analysis (priority order)
  ai_problem_solved: string | null;
  ai_predicted_usecases: string[];    // #1 PRIORITY
  ai_problem_type_tags: string[];     // #2
  ai_domain_tags: string[];           // #3
  ai_summary: string | null;
  
  // Analysis status (background job)
  analysis_status: AnalysisStatus;
  analysis_error: string | null;
  
  // Metadata
  first_indexed_by: string | null;
  first_indexed_at: string;
  last_synced_at: string;
}

// User's personal data for a repo
export interface UserRepoTags {
  id: string;
  user_id: string;
  repo_id: string;
  
  // Personal tags = Collections
  // VD: ["my-auth-tools", "daily-driver", "try-later"]
  personal_tags: string[];
  personal_usecases: string[];
  notes: string | null;
  is_favorite: boolean;
  is_private: boolean;
  added_at: string;
}

// Combined: Repo + User's personal data
export interface RepoWithUserData extends Repo {
  personal_tags: string[];
  personal_usecases: string[];
  notes: string | null;
  is_favorite: boolean;
  added_at: string;
}

// AI Analysis result
export interface AIAnalysisResult {
  problem_solved: string;
  predicted_usecases: string[];   // #1 PRIORITY
  problem_type_tags: string[];    // #2
  domain_tags: string[];          // #3
  summary: string;
}

// Search
export interface SearchResult {
  repo: RepoWithUserData;
  similarity_score?: number;
  matched_usecases?: string[];
}

export interface SearchParams {
  query: string;
  user_id: string;
  filter_tag?: string;      // Filter by personal tag (= collection)
  limit?: number;
}

// User's collections = grouped by personal tags
export interface UserCollection {
  tag_name: string;
  repo_count: number;
}
```

---

## 8. API Specification

### REST Endpoints

```yaml
# Repos
POST   /api/repos              # Add new repo (input: github_url)
GET    /api/repos              # List user's repos (paginated)
GET    /api/repos/:id          # Get repo detail
PATCH  /api/repos/:id          # Update personal tags/notes
DELETE /api/repos/:id          # Remove from collection
POST   /api/repos/:id/resync   # Re-fetch and re-analyze

# Search
GET    /api/search             # Search repos
       ?q=query                # Natural language query
       ?tags=tag1,tag2         # Filter by tags
       ?type=semantic|exact    # Search type
       ?limit=10               # Results limit

# Tags
GET    /api/tags               # List all tags with counts
GET    /api/tags/suggest       # Suggest similar tags

# Health
GET    /api/health             # Health check
```

### Request/Response Examples

```json
// POST /api/repos
// Request
{
  "github_url": "https://github.com/anthropics/anthropic-cookbook"
}

// Response 201
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "github_url": "https://github.com/anthropics/anthropic-cookbook",
  "owner": "anthropics",
  "name": "anthropic-cookbook",
  "full_name": "anthropics/anthropic-cookbook",
  "description": "A collection of notebooks/recipes showcasing some fun and effective ways of using Claude.",
  "stars_count": 5234,
  "languages": {"Jupyter Notebook": 234567, "Python": 45678},
  "github_topics": ["ai", "claude", "llm", "machine-learning"],
  "ai_problem_solved": "Provides practical examples and recipes for building applications with Claude AI.",
  "ai_domain_tags": ["ai", "llm", "developer-tools", "education"],
  "ai_problem_type_tags": ["documentation", "examples", "tutorials"],
  "ai_predicted_usecases": ["learning-claude-api", "building-ai-apps", "prompt-engineering"],
  "ai_summary": "Official cookbook from Anthropic with practical recipes for Claude integration...",
  "indexed_at": "2026-01-15T10:30:00Z"
}

// GET /api/search?q=authentication%20library%20with%20oauth&limit=5
// Response 200
{
  "results": [
    {
      "repo": {
        "id": "...",
        "full_name": "nextauthjs/next-auth",
        "description": "Authentication for Next.js",
        "stars_count": 15234,
        "ai_domain_tags": ["auth", "nextjs", "web"],
        "ai_problem_type_tags": ["authentication", "oauth", "session-management"],
        "ai_predicted_usecases": ["user-authentication", "social-login", "jwt-sessions"]
      },
      "similarity_score": 0.94,
      "match_type": "semantic"
    }
  ],
  "total": 12
}
```

---

## 9. User Flows & Sequence Diagrams

### Flow 1: Add Repository

```
┌──────┐      ┌──────────┐      ┌────────────┐      ┌────────┐      ┌─────────┐      ┌──────────┐
│ User │      │ Frontend │      │ API Server │      │ GitHub │      │ Claude  │      │ Supabase │
└──┬───┘      └────┬─────┘      └─────┬──────┘      └───┬────┘      └────┬────┘      └────┬─────┘
   │               │                  │                 │                │                │
   │ Paste URL     │                  │                 │                │                │
   │──────────────>│                  │                 │                │                │
   │               │                  │                 │                │                │
   │               │ POST /api/repos  │                 │                │                │
   │               │─────────────────>│                 │                │                │
   │               │                  │                 │                │                │
   │               │                  │ Validate URL    │                │                │
   │               │                  │ Check duplicate │                │                │
   │               │                  │                 │                │                │
   │               │                  │ GET /repos/...  │                │                │
   │               │                  │────────────────>│                │                │
   │               │                  │<────────────────│                │                │
   │               │                  │ Repo metadata   │                │                │
   │               │                  │                 │                │                │
   │               │                  │ GET README      │                │                │
   │               │                  │────────────────>│                │                │
   │               │                  │<────────────────│                │                │
   │               │                  │                 │                │                │
   │               │                  │ Analyze repo    │                │                │
   │               │                  │────────────────────────────────>│                │
   │               │                  │<────────────────────────────────│                │
   │               │                  │ AI tags, summary│                │                │
   │               │                  │                 │                │                │
   │               │                  │ Generate embedding              │                │
   │               │                  │────────────────────────────────>│                │
   │               │                  │<────────────────────────────────│                │
   │               │                  │                 │                │                │
   │               │                  │ INSERT repo     │                │                │
   │               │                  │───────────────────────────────────────────────>│
   │               │                  │<───────────────────────────────────────────────│
   │               │                  │                 │                │                │
   │               │<─────────────────│                 │                │                │
   │               │ 201 + Repo data  │                 │                │                │
   │               │                  │                 │                │                │
   │<──────────────│                  │                 │                │                │
   │ Show result   │                  │                 │                │                │
```

### Flow 2: Search Repositories

```
┌──────┐      ┌──────────┐      ┌────────────┐      ┌─────────┐      ┌──────────┐
│ User │      │ Frontend │      │ API Server │      │ Voyage  │      │ Supabase │
└──┬───┘      └────┬─────┘      └─────┬──────┘      └────┬────┘      └────┬─────┘
   │               │                  │                  │                │
   │ Search query  │                  │                  │                │
   │──────────────>│                  │                  │                │
   │               │                  │                  │                │
   │               │ GET /api/search  │                  │                │
   │               │─────────────────>│                  │                │
   │               │                  │                  │                │
   │               │                  │ Generate embedding               │
   │               │                  │─────────────────>│                │
   │               │                  │<─────────────────│                │
   │               │                  │                  │                │
   │               │                  │ Vector search    │                │
   │               │                  │─────────────────────────────────>│
   │               │                  │<─────────────────────────────────│
   │               │                  │ Ranked results   │                │
   │               │                  │                  │                │
   │               │<─────────────────│                  │                │
   │<──────────────│ Display results  │                  │                │
```

### Flow 3: MCP Query from Code Agent

```
┌─────────────┐      ┌────────────┐      ┌────────────┐      ┌──────────┐
│ Code Agent  │      │ MCP Server │      │ API Server │      │ Supabase │
└──────┬──────┘      └─────┬──────┘      └─────┬──────┘      └────┬─────┘
       │                   │                   │                  │
       │ tool: search_repos│                   │                  │
       │ "auth library"    │                   │                  │
       │──────────────────>│                   │                  │
       │                   │                   │                  │
       │                   │ POST /api/search  │                  │
       │                   │──────────────────>│                  │
       │                   │                   │                  │
       │                   │                   │ Query + rank     │
       │                   │                   │─────────────────>│
       │                   │                   │<─────────────────│
       │                   │                   │                  │
       │                   │<──────────────────│                  │
       │<──────────────────│ Formatted results │                  │
```

---

## 10. UI/UX Wireframes

### 10.1 Main Dashboard

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  🗂️ RepoMap                                              [mock_user] ▼      │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │ 🔍 Search repos by use case...                                    🔎  │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │ + Add Repo │  https://github.com/owner/repo                   [Add]   │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
│  Popular Tags: [ai] [devtools] [auth] [cli] [react] [typescript]           │
│                                                                             │
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                             │
│  📚 Your Repos (247)                                    Sort: [Recent ▼]   │
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │  anthropics/claude-code                                   ⭐ 12,342   │  │
│  │  AI-powered coding assistant CLI tool                                │  │
│  │                                                                       │  │
│  │  🏷️ Domain: [ai-agent] [developer-tools] [cli]                       │  │
│  │  🔧 Type: [code-generation] [automation]                             │  │
│  │  💡 Use: coding-assistance, code-review, refactoring                 │  │
│  │  📌 Your tags: [daily-driver] [must-have]                            │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │  vercel/ai                                                ⭐ 8,156    │  │
│  │  Build AI-powered apps with React, Svelte, Vue, Solid               │  │
│  │                                                                       │  │
│  │  🏷️ Domain: [ai-sdk] [frontend] [streaming]                          │  │
│  │  🔧 Type: [sdk] [ui-components]                                      │  │
│  │  💡 Use: ai-chat-ui, streaming-responses, multi-provider             │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
│                            [Load More...]                                   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 10.2 Repo Detail / Edit Page

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  🗂️ RepoMap                                              [mock_user] ▼      │
├─────────────────────────────────────────────────────────────────────────────┤
│  ← Back to list                                                             │
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │  anthropics/anthropic-cookbook                            ⭐ 5,234    │  │
│  │  https://github.com/anthropics/anthropic-cookbook          [↗ Open]  │  │
│  │                                                                       │  │
│  │  Languages: Jupyter Notebook (67%), Python (33%)                     │  │
│  │  Topics: ai, claude, llm, machine-learning                           │  │
│  │  License: MIT                                                        │  │
│  │  Last synced: 2 hours ago                              [🔄 Resync]   │  │
│  │                                                                       │  │
│  │  ─────────────────────────────────────────────────────────────────── │  │
│  │                                                                       │  │
│  │  📝 Problem Solved                                    [AI Generated] │  │
│  │  ┌─────────────────────────────────────────────────────────────────┐ │  │
│  │  │ Provides practical examples and recipes for building           │ │  │
│  │  │ applications with Claude AI, covering common patterns like     │ │  │
│  │  │ RAG, tool use, prompt engineering, and multimodal inputs.      │ │  │
│  │  └─────────────────────────────────────────────────────────────────┘ │  │
│  │                                                                       │  │
│  │  🏷️ Domain Tags                                                      │  │
│  │  [ai] [llm] [developer-tools] [education]              [+ Add tag]   │  │
│  │                                                                       │  │
│  │  🔧 Problem Type                                                      │  │
│  │  [documentation] [examples] [tutorials]                [+ Add tag]   │  │
│  │                                                                       │  │
│  │  💡 Predicted Use Cases                                               │  │
│  │  [learning-claude-api] [building-ai-apps] [prompt-engineering]       │  │
│  │  [rag-implementation]                                  [+ Add tag]   │  │
│  │                                                                       │  │
│  │  ─────────────────────────────────────────────────────────────────── │  │
│  │                                                                       │  │
│  │  📌 Your Personal Tags                                               │  │
│  │  [reference] [anthropic-official]                      [+ Add tag]   │  │
│  │                                                                       │  │
│  │  📝 Your Notes                                                        │  │
│  │  ┌─────────────────────────────────────────────────────────────────┐ │  │
│  │  │ Great starting point for Claude projects. The RAG examples     │ │  │
│  │  │ are particularly useful. Check the tool_use folder first.      │ │  │
│  │  └─────────────────────────────────────────────────────────────────┘ │  │
│  │                                                                       │  │
│  │  ☆ Add to Favorites    🔒 Private (only you can see)                │  │
│  │                                                                       │  │
│  │                                     [Save Changes]    [🗑️ Delete]    │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 10.3 Search Results

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  🗂️ RepoMap                                              [mock_user] ▼      │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │ 🔍 authentication library with oauth support                      🔎  │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
│  Found 12 repos • Search type: Semantic + Tags                              │
│                                                                             │
│  Filter by: [All] [auth] [nodejs] [python] [nextjs]                        │
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │                                                        Match: 94% 🎯  │  │
│  │  nextauthjs/next-auth                                     ⭐ 15,234   │  │
│  │  Authentication for Next.js                                          │  │
│  │                                                                       │  │
│  │  🏷️ [auth] [oauth] [nextjs] [session-management]                     │  │
│  │  💡 OAuth providers, JWT, database sessions                          │  │
│  │  📌 You tagged: [production-ready] [goto-auth]                       │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │                                                        Match: 89%     │  │
│  │  lucia-auth/lucia                                         ⭐ 9,821    │  │
│  │  Authentication library for modern frameworks                        │  │
│  │                                                                       │  │
│  │  🏷️ [auth] [session] [typescript] [framework-agnostic]               │  │
│  │  💡 Session management, multiple frameworks support                  │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
│                            [Load More...]                                   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 11. AI Analysis Specification

### Analysis Priority

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    AI ANALYSIS PRIORITY                                 │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  #1 PREDICTED USE CASES (Highest Priority)                             │
│  ═══════════════════════════════════════════                           │
│  "Khi nào tôi sẽ cần dùng repo này?"                                   │
│                                                                         │
│  Examples:                                                              │
│  • building-chat-ui                                                    │
│  • user-authentication                                                 │
│  • generating-pdf-from-html                                            │
│  • handling-file-uploads                                               │
│  • managing-api-rate-limits                                            │
│  • creating-cli-tools                                                  │
│                                                                         │
│  Format: verb-ing + object (action-oriented)                           │
│                                                                         │
│  ─────────────────────────────────────────────────────────────────────  │
│                                                                         │
│  #2 Problem Type                                                        │
│  What category of problem does this solve?                             │
│  • authentication, caching, state-management, etc.                     │
│                                                                         │
│  ─────────────────────────────────────────────────────────────────────  │
│                                                                         │
│  #3 Domain                                                              │
│  What area/field is this for?                                          │
│  • ai, devtools, web-framework, database, etc.                         │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

### Analysis Prompt Template

```typescript
const ANALYSIS_PROMPT = `You are an expert software analyst. Analyze this GitHub repository and extract structured information for a developer knowledge base.

## Repository Information

**Repository**: {owner}/{name}
**Description**: {description}
**Stars**: {stars_count}
**Languages**: {languages}
**GitHub Topics**: {topics}

## README Content

{readme_content}

---

## Your Task

Analyze this repository and provide information in PRIORITY ORDER:

### 1. Problem Solved (2-3 sentences)
What specific problem does this repository solve? Be concrete and practical.

### 2. PREDICTED USE CASES (HIGHEST PRIORITY - 5-8 items)
**This is the most important field.** Answer: "When would a developer need this?"

Format: action-verb + object (e.g., "building-chat-ui", "handling-file-uploads")

Think about SPECIFIC scenarios:
- What task triggers the need for this repo?
- What is the developer trying to accomplish?
- In what situation would someone search for this?

Examples of good use cases:
- "building-chat-ui" (not just "chat")
- "authenticating-users-with-oauth" (not just "auth")
- "generating-pdf-from-html" (not just "pdf")
- "rate-limiting-api-requests" (not just "rate-limit")

### 3. Problem Type Tags (2-4 tags)
What TYPE of problem is being solved?
Examples: authentication, file-upload, state-management, caching, logging, testing

### 4. Domain Tags (3-5 tags)
What domain/area does this belong to?
Examples: ai, devtools, web-framework, database, cli, ui-component

### 5. Summary (1 paragraph)
A concise summary optimized for semantic search. Focus on USE CASES and scenarios.

---

## Output Format

Respond ONLY with valid JSON (no markdown, no explanation):

{
  "problem_solved": "...",
  "predicted_usecases": ["building-x", "handling-y", "creating-z", ...],
  "problem_type_tags": ["...", "..."],
  "domain_tags": ["...", "..."],
  "summary": "..."
}

## Critical Guidelines

- **USE CASES are the #1 priority** - generate at least 5, up to 8
- Use lowercase, hyphenated format (e.g., "building-chat-ui")
- Use cases should be ACTION-ORIENTED (verb-ing + noun)
- Be SPECIFIC rather than generic
- Think: "What would a developer type when searching for this?"
- Each use case should be a distinct scenario`;
```

### Implementation

```typescript
// lib/ai/analyze-repo.ts

import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic();

interface RepoContext {
  owner: string;
  name: string;
  description: string | null;
  stars_count: number;
  languages: Record<string, number>;
  topics: string[];
  readme_content: string | null;
}

interface AnalysisResult {
  problem_solved: string;
  predicted_usecases: string[];   // #1 Priority
  problem_type_tags: string[];    // #2
  domain_tags: string[];          // #3
  summary: string;
}

export async function analyzeRepository(context: RepoContext): Promise<AnalysisResult> {
  const prompt = buildPrompt(context);
  
  const response = await anthropic.messages.create({
    model: 'claude-3-haiku-20240307',
    max_tokens: 1024,
    messages: [{ role: 'user', content: prompt }]
  });

  const content = response.content[0];
  if (content.type !== 'text') {
    throw new Error('Unexpected response type');
  }

  const result = JSON.parse(content.text) as AnalysisResult;
  return validateAndNormalize(result);
}

function validateAndNormalize(result: AnalysisResult): AnalysisResult {
  return {
    problem_solved: result.problem_solved?.trim() || 'Unknown',
    // USE CASES: ensure at least 3, normalize format
    predicted_usecases: normalizeUseCases(result.predicted_usecases || []),
    problem_type_tags: normalizeTags(result.problem_type_tags || []),
    domain_tags: normalizeTags(result.domain_tags || []),
    summary: result.summary?.trim() || ''
  };
}

// Special normalization for use cases - must be action-oriented
function normalizeUseCases(usecases: string[]): string[] {
  return usecases
    .map(uc => uc.toLowerCase().trim().replace(/\s+/g, '-'))
    .filter(uc => uc.length > 0 && uc.length < 60)
    .filter(uc => uc.includes('-'))  // Must be action-oriented (verb-noun)
    .slice(0, 10);
}

function normalizeTags(tags: string[]): string[] {
  return tags
    .map(tag => tag.toLowerCase().trim().replace(/\s+/g, '-'))
    .filter(tag => tag.length > 0 && tag.length < 50)
    .slice(0, 8);
}
```

### Embedding Generation (Use Case Focused)

```typescript
// lib/ai/embeddings.ts

export async function generateEmbedding(text: string): Promise<number[]> {
  const response = await fetch('https://api.voyageai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.VOYAGE_API_KEY}`
    },
    body: JSON.stringify({
      model: 'voyage-2',
      input: text,
      input_type: 'document'
    })
  });

  const data = await response.json();
  return data.data[0].embedding;
}

// Build embedding text with USE CASES as primary content
export function buildEmbeddingText(repo: {
  name: string;
  description: string | null;
  ai_problem_solved: string | null;
  ai_predicted_usecases: string[];    // Primary - repeated for weight
  ai_problem_type_tags: string[];
  ai_domain_tags: string[];
  ai_summary: string | null;
}): string {
  // Use cases are repeated to increase their weight in the embedding
  const usecasesText = repo.ai_predicted_usecases.join(' ');
  
  return [
    // Use cases first and repeated for emphasis
    usecasesText,
    usecasesText,  // Repeat for higher weight
    repo.ai_problem_solved,
    repo.name,
    repo.description,
    repo.ai_problem_type_tags.join(' '),
    repo.ai_domain_tags.join(' '),
    repo.ai_summary
  ].filter(Boolean).join(' ');
}
```

---

## 12. MCP Integration

### MCP Server Implementation

```typescript
// mcp-server/index.ts

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

const API_BASE_URL = process.env.REPOMAP_API_URL || 'http://localhost:3000';

const server = new Server(
  { name: 'repomap-mcp', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

// Define available tools
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'search_repos',
      description: 'Search indexed GitHub repositories by use case, domain, or problem type.',
      inputSchema: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'Natural language query. Example: "authentication library with OAuth"'
          },
          tags: {
            type: 'array',
            items: { type: 'string' },
            description: 'Optional: Filter by specific tags'
          },
          limit: {
            type: 'number',
            description: 'Number of results (default: 5, max: 20)'
          }
        },
        required: ['query']
      }
    },
    {
      name: 'get_repo_detail',
      description: 'Get detailed information about a specific indexed repository.',
      inputSchema: {
        type: 'object',
        properties: {
          repo_name: {
            type: 'string',
            description: 'Full repository name: "owner/repo"'
          }
        },
        required: ['repo_name']
      }
    },
    {
      name: 'list_repos_by_tag',
      description: 'List all indexed repositories with a specific tag.',
      inputSchema: {
        type: 'object',
        properties: {
          tag: { type: 'string', description: 'Tag to filter by' },
          limit: { type: 'number', description: 'Results limit (default: 10)' }
        },
        required: ['tag']
      }
    },
    {
      name: 'get_popular_tags',
      description: 'Get list of popular tags in the repository index.',
      inputSchema: {
        type: 'object',
        properties: {
          type: {
            type: 'string',
            enum: ['domain', 'problem_type', 'usecase', 'all'],
            description: 'Type of tags to retrieve'
          },
          limit: { type: 'number', description: 'Number of tags (default: 20)' }
        }
      }
    }
  ]
}));

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'search_repos': {
        const { query, tags, limit = 5 } = args as any;
        const params = new URLSearchParams({ q: query, limit: String(Math.min(limit, 20)) });
        if (tags?.length) params.set('tags', tags.join(','));

        const response = await fetch(`${API_BASE_URL}/api/search?${params}`);
        const data = await response.json();
        return { content: [{ type: 'text', text: formatSearchResults(data.results) }] };
      }

      case 'get_repo_detail': {
        const { repo_name } = args as any;
        const response = await fetch(`${API_BASE_URL}/api/repos/by-name/${encodeURIComponent(repo_name)}`);
        if (!response.ok) {
          return { content: [{ type: 'text', text: `Repository "${repo_name}" not found.` }] };
        }
        const repo = await response.json();
        return { content: [{ type: 'text', text: formatRepoDetail(repo) }] };
      }

      case 'list_repos_by_tag': {
        const { tag, limit = 10 } = args as any;
        const response = await fetch(`${API_BASE_URL}/api/search?tags=${encodeURIComponent(tag)}&limit=${limit}`);
        const data = await response.json();
        return { content: [{ type: 'text', text: formatSearchResults(data.results) }] };
      }

      case 'get_popular_tags': {
        const { type = 'all', limit = 20 } = args as any;
        const response = await fetch(`${API_BASE_URL}/api/tags?type=${type}&limit=${limit}`);
        const data = await response.json();
        return { content: [{ type: 'text', text: formatTags(data.tags) }] };
      }

      default:
        return { content: [{ type: 'text', text: `Unknown tool: ${name}` }], isError: true };
    }
  } catch (error) {
    return { content: [{ type: 'text', text: `Error: ${error}` }], isError: true };
  }
});

function formatSearchResults(results: any[]): string {
  if (!results.length) return 'No repositories found.';
  return results.map((r, i) => {
    const repo = r.repo;
    const score = r.similarity_score ? ` (${Math.round(r.similarity_score * 100)}% match)` : '';
    return `${i + 1}. **${repo.full_name}**${score}
   ⭐ ${repo.stars_count} | ${repo.ai_domain_tags.join(', ')}
   Problem: ${repo.ai_problem_solved}
   URL: https://github.com/${repo.full_name}`;
  }).join('\n\n');
}

function formatRepoDetail(repo: any): string {
  return `# ${repo.full_name}
⭐ ${repo.stars_count} | ${Object.keys(repo.languages).join(', ')}

## Problem Solved
${repo.ai_problem_solved}

## Tags
Domain: ${repo.ai_domain_tags.join(', ')}
Type: ${repo.ai_problem_type_tags.join(', ')}
Use Cases: ${repo.ai_predicted_usecases.join(', ')}

URL: https://github.com/${repo.full_name}`;
}

function formatTags(tags: any[]): string {
  return tags.map(t => `- ${t.tag_name} (${t.usage_count} repos)`).join('\n');
}

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('RepoMap MCP Server running');
}

main().catch(console.error);
```

### Claude Desktop Configuration

```json
// ~/.config/claude/claude_desktop_config.json
{
  "mcpServers": {
    "repomap": {
      "command": "node",
      "args": ["/path/to/repomap/mcp-server/dist/index.js"],
      "env": {
        "REPOMAP_API_URL": "http://localhost:3000"
      }
    }
  }
}
```

---

## 13. Telegram AI Agent Specification

### Overview

Telegram AI Agent là một **conversational AI** sử dụng Claude để chat tự nhiên với users. Agent có thể:
- Hiểu intent từ natural language
- Tự động detect GitHub URLs trong conversation
- Search repos bằng mô tả use case
- Hỏi clarifying questions khi cần
- Nhớ context trong conversation

### Conversation Examples

```
User: hey, tìm giúp mình repo nào có thể làm auth cho nextjs
Agent: Tôi tìm thấy một số repos phù hợp cho authentication với Next.js:

1. **nextauthjs/next-auth** ⭐ 15,234 (94% match)
   OAuth providers, JWT, database sessions
   
2. **lucia-auth/lucia** ⭐ 9,821 (89% match)
   Framework-agnostic, TypeScript native

Bạn muốn xem chi tiết repo nào?

---

User: https://github.com/anthropics/claude-code
Agent: Đã thêm repo! 🎉

**anthropics/claude-code** ⭐ 12,342

📝 Problem: CLI tool cho phép developers delegate coding tasks cho AI

🏷️ Tags: ai-agent, cli, developer-tools, code-generation

💡 Use cases: coding-assistance, code-review, refactoring

Bạn muốn thêm personal tags nào không?

---

User: mình đang cần tool để generate pdf từ html
Agent: Để tôi tìm repos liên quan đến HTML to PDF...

Tìm thấy 3 repos phù hợp:

1. **puppeteer/puppeteer** ⭐ 85,234
   Headless Chrome, có thể render HTML và export PDF
   
2. **nicklockwood/SwiftFormat** ... 

Bạn cần cho project gì? Web app hay CLI tool? Tôi có thể filter chính xác hơn.

---

User: save this https://github.com/vercel/ai với tag "daily-use"
Agent: ✅ Đã thêm **vercel/ai** với personal tag "daily-use"!

⭐ 8,156 stars
📝 SDK để build AI-powered apps với React/Svelte/Vue
🏷️ ai-sdk, streaming, frontend + your tag: daily-use
```

### Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        TELEGRAM AI AGENT                                │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│   ┌─────────────┐                                                       │
│   │  Telegram   │                                                       │
│   │   User      │                                                       │
│   └──────┬──────┘                                                       │
│          │ message                                                      │
│          ▼                                                              │
│   ┌─────────────────────────────────────────────────────────────────┐  │
│   │                     Grammy Bot Handler                           │  │
│   │  - Receive messages                                              │  │
│   │  - Manage conversation sessions                                  │  │
│   │  - Send responses                                                │  │
│   └─────────────────────────┬───────────────────────────────────────┘  │
│                             │                                           │
│                             ▼                                           │
│   ┌─────────────────────────────────────────────────────────────────┐  │
│   │                    Claude AI (Haiku/Sonnet)                      │  │
│   │                                                                   │  │
│   │  System Prompt:                                                  │  │
│   │  - You are RepoMap assistant                                     │  │
│   │  - Help users save and find GitHub repos                         │  │
│   │  - Available tools: add_repo, search_repos, get_recent...        │  │
│   │                                                                   │  │
│   │  Tools:                                                          │  │
│   │  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐                │  │
│   │  │  add_repo   │ │search_repos │ │ get_recent  │                │  │
│   │  └─────────────┘ └─────────────┘ └─────────────┘                │  │
│   │  ┌─────────────┐ ┌─────────────┐                                 │  │
│   │  │ get_detail  │ │ add_tags    │                                 │  │
│   │  └─────────────┘ └─────────────┘                                 │  │
│   └─────────────────────────┬───────────────────────────────────────┘  │
│                             │ tool calls                               │
│                             ▼                                           │
│   ┌─────────────────────────────────────────────────────────────────┐  │
│   │                     RepoMap API                                   │  │
│   │  POST /api/repos                                                 │  │
│   │  GET  /api/search                                                │  │
│   │  GET  /api/repos                                                 │  │
│   │  PATCH /api/repos/:id                                            │  │
│   └─────────────────────────────────────────────────────────────────┘  │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

### Agent Tools Definition

```typescript
// telegram-bot/tools.ts

export const AGENT_TOOLS = [
  {
    name: 'add_repo',
    description: 'Add a GitHub repository to the index. Use when user shares a GitHub URL or asks to save/add a repo.',
    input_schema: {
      type: 'object',
      properties: {
        github_url: {
          type: 'string',
          description: 'The GitHub repository URL'
        },
        personal_tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional personal tags the user wants to add'
        }
      },
      required: ['github_url']
    }
  },
  {
    name: 'search_repos',
    description: 'Search indexed repositories by use case, problem, or domain. Use when user asks to find repos for a specific purpose.',
    input_schema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Natural language search query describing what user is looking for'
        },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional tags to filter by'
        },
        limit: {
          type: 'number',
          description: 'Number of results (default: 5)'
        }
      },
      required: ['query']
    }
  },
  {
    name: 'get_recent_repos',
    description: 'Get recently indexed repositories. Use when user asks about recent additions or wants to see their latest repos.',
    input_schema: {
      type: 'object',
      properties: {
        limit: {
          type: 'number',
          description: 'Number of repos to return (default: 5, max: 10)'
        }
      }
    }
  },
  {
    name: 'get_repo_detail',
    description: 'Get detailed information about a specific repository. Use when user asks for more details about a repo.',
    input_schema: {
      type: 'object',
      properties: {
        repo_name: {
          type: 'string',
          description: 'Full repository name (owner/repo)'
        }
      },
      required: ['repo_name']
    }
  },
  {
    name: 'update_repo_tags',
    description: 'Add or update personal tags for a repository. Use when user wants to tag or organize a repo.',
    input_schema: {
      type: 'object',
      properties: {
        repo_name: {
          type: 'string',
          description: 'Full repository name (owner/repo)'
        },
        personal_tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Tags to add'
        },
        notes: {
          type: 'string',
          description: 'Optional notes about the repo'
        }
      },
      required: ['repo_name']
    }
  },
  {
    name: 'list_tags',
    description: 'List popular tags in the index. Use when user wants to browse by tags or see what categories exist.',
    input_schema: {
      type: 'object',
      properties: {
        type: {
          type: 'string',
          enum: ['domain', 'problem_type', 'usecase', 'all'],
          description: 'Type of tags to list'
        },
        limit: {
          type: 'number',
          description: 'Number of tags (default: 20)'
        }
      }
    }
  }
];
```

### System Prompt

```typescript
// telegram-bot/prompts.ts

export const SYSTEM_PROMPT = `You are RepoMap Assistant, a helpful AI that helps developers save and find GitHub repositories.

## Your Capabilities

You help users:
1. **Save repos**: When users share GitHub URLs, add them to their index
2. **Find repos**: Search by use case, problem type, or domain
3. **Organize**: Help users tag and categorize their repos
4. **Recall**: Help users find repos they've saved before

## Conversation Style

- Be concise and helpful
- Use Vietnamese if user writes in Vietnamese, English otherwise
- Format repo results clearly with stars, tags, and use cases
- Ask clarifying questions when the search intent is unclear
- Proactively suggest related repos or tags

## Detecting GitHub URLs

When you see a GitHub URL in any message, automatically add it using the add_repo tool.
URLs look like: https://github.com/owner/repo

## Search Behavior

When user describes a need (e.g., "I need something for authentication"):
1. Use search_repos with a descriptive query
2. Present top results with relevance scores
3. Offer to show more details or filter further

## Response Format

For search results:
\`\`\`
1. **owner/repo** ⭐ stars (match%)
   Brief description
   🏷️ key tags
   💡 main use case
\`\`\`

For added repos:
\`\`\`
✅ Added **owner/repo**!
⭐ stars
📝 problem solved
🏷️ generated tags
\`\`\`

## Important Rules

- Always use tools to interact with the RepoMap API
- Never make up repo information - only report what tools return
- If a search returns no results, suggest broadening the query
- Remember context within the conversation`;
```

### Full Implementation

```typescript
// telegram-bot/index.ts

import { Bot, Context, session } from 'grammy';
import Anthropic from '@anthropic-ai/sdk';
import { AGENT_TOOLS } from './tools';
import { SYSTEM_PROMPT } from './prompts';

const bot = new Bot(process.env.TELEGRAM_BOT_TOKEN!);
const anthropic = new Anthropic();
const API_BASE_URL = process.env.REPOMAP_API_URL || 'http://localhost:3000';

// Session for conversation history
interface SessionData {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
}

bot.use(session({
  initial: (): SessionData => ({ messages: [] })
}));

// Tool execution
async function executeTool(name: string, input: any): Promise<string> {
  try {
    switch (name) {
      case 'add_repo': {
        const response = await fetch(`${API_BASE_URL}/api/repos`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            github_url: input.github_url,
            personal_tags: input.personal_tags 
          })
        });
        
        if (!response.ok) {
          const error = await response.json();
          return JSON.stringify({ error: error.message || 'Failed to add repo' });
        }
        
        return JSON.stringify(await response.json());
      }
      
      case 'search_repos': {
        const params = new URLSearchParams({
          q: input.query,
          limit: String(input.limit || 5)
        });
        if (input.tags?.length) {
          params.set('tags', input.tags.join(','));
        }
        
        const response = await fetch(`${API_BASE_URL}/api/search?${params}`);
        return JSON.stringify(await response.json());
      }
      
      case 'get_recent_repos': {
        const response = await fetch(
          `${API_BASE_URL}/api/repos?limit=${input.limit || 5}&sort=recent`
        );
        return JSON.stringify(await response.json());
      }
      
      case 'get_repo_detail': {
        const response = await fetch(
          `${API_BASE_URL}/api/repos/by-name/${encodeURIComponent(input.repo_name)}`
        );
        if (!response.ok) {
          return JSON.stringify({ error: 'Repo not found' });
        }
        return JSON.stringify(await response.json());
      }
      
      case 'update_repo_tags': {
        // First get repo ID by name
        const getResponse = await fetch(
          `${API_BASE_URL}/api/repos/by-name/${encodeURIComponent(input.repo_name)}`
        );
        if (!getResponse.ok) {
          return JSON.stringify({ error: 'Repo not found' });
        }
        const repo = await getResponse.json();
        
        // Then update
        const updateResponse = await fetch(`${API_BASE_URL}/api/repos/${repo.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            personal_tags: input.personal_tags,
            notes: input.notes
          })
        });
        return JSON.stringify(await updateResponse.json());
      }
      
      case 'list_tags': {
        const response = await fetch(
          `${API_BASE_URL}/api/tags?type=${input.type || 'all'}&limit=${input.limit || 20}`
        );
        return JSON.stringify(await response.json());
      }
      
      default:
        return JSON.stringify({ error: `Unknown tool: ${name}` });
    }
  } catch (error) {
    return JSON.stringify({ error: String(error) });
  }
}

// Process message with Claude
async function processWithClaude(
  userMessage: string, 
  conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }>
): Promise<string> {
  
  // Build messages with history (keep last 10 exchanges for context)
  const messages = [
    ...conversationHistory.slice(-20),
    { role: 'user' as const, content: userMessage }
  ];
  
  let response = await anthropic.messages.create({
    model: 'claude-3-haiku-20240307',
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    tools: AGENT_TOOLS,
    messages
  });
  
  // Handle tool use loop
  while (response.stop_reason === 'tool_use') {
    const toolUseBlocks = response.content.filter(
      (block): block is Anthropic.ToolUseBlock => block.type === 'tool_use'
    );
    
    const toolResults = await Promise.all(
      toolUseBlocks.map(async (toolUse) => ({
        type: 'tool_result' as const,
        tool_use_id: toolUse.id,
        content: await executeTool(toolUse.name, toolUse.input)
      }))
    );
    
    // Continue conversation with tool results
    response = await anthropic.messages.create({
      model: 'claude-3-haiku-20240307',
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      tools: AGENT_TOOLS,
      messages: [
        ...messages,
        { role: 'assistant', content: response.content },
        { role: 'user', content: toolResults }
      ]
    });
  }
  
  // Extract text response
  const textBlock = response.content.find(
    (block): block is Anthropic.TextBlock => block.type === 'text'
  );
  
  return textBlock?.text || 'Sorry, I could not process that request.';
}

// Handle all messages
bot.on('message:text', async (ctx) => {
  const userMessage = ctx.message.text;
  const session = ctx.session as SessionData;
  
  // Show typing indicator
  await ctx.replyWithChatAction('typing');
  
  try {
    // Process with Claude
    const response = await processWithClaude(userMessage, session.messages);
    
    // Update conversation history
    session.messages.push(
      { role: 'user', content: userMessage },
      { role: 'assistant', content: response }
    );
    
    // Keep history manageable
    if (session.messages.length > 40) {
      session.messages = session.messages.slice(-40);
    }
    
    // Send response (split if too long for Telegram)
    if (response.length > 4000) {
      const chunks = response.match(/.{1,4000}/gs) || [];
      for (const chunk of chunks) {
        await ctx.reply(chunk, { parse_mode: 'Markdown' });
      }
    } else {
      await ctx.reply(response, { parse_mode: 'Markdown' });
    }
    
  } catch (error) {
    console.error('Error processing message:', error);
    await ctx.reply('Sorry, something went wrong. Please try again.');
  }
});

// Start command with welcome message
bot.command('start', async (ctx) => {
  const session = ctx.session as SessionData;
  session.messages = []; // Clear history on start
  
  await ctx.reply(
    `🗂️ *RepoMap AI Assistant*\n\n` +
    `Tôi giúp bạn lưu và tìm GitHub repos!\n\n` +
    `*Cách sử dụng:*\n` +
    `• Paste GitHub URL để lưu repo\n` +
    `• Mô tả nhu cầu để tìm repo\n` +
    `• Chat tự nhiên, tôi sẽ hiểu!\n\n` +
    `*Ví dụ:*\n` +
    `"tìm giúp mình lib auth cho nextjs"\n` +
    `"https://github.com/vercel/ai"\n` +
    `"có repo nào về pdf generation không?"\n\n` +
    `Hãy bắt đầu nào! 🚀`,
    { parse_mode: 'Markdown' }
  );
});

// Clear history command
bot.command('clear', async (ctx) => {
  const session = ctx.session as SessionData;
  session.messages = [];
  await ctx.reply('🧹 Conversation history cleared!');
});

// Help command
bot.command('help', async (ctx) => {
  await ctx.reply(
    `🗂️ *RepoMap Help*\n\n` +
    `*Lưu repo:*\n` +
    `• Paste link GitHub\n` +
    `• "save https://github.com/... với tag xyz"\n\n` +
    `*Tìm repo:*\n` +
    `• "tìm repo về authentication"\n` +
    `• "cần tool generate pdf"\n` +
    `• "có gì về react state management?"\n\n` +
    `*Khác:*\n` +
    `• "show recent repos"\n` +
    `• "chi tiết về owner/repo"\n` +
    `• "list tags"\n\n` +
    `/clear - Xóa lịch sử chat\n` +
    `/start - Bắt đầu lại`,
    { parse_mode: 'Markdown' }
  );
});

// Error handling
bot.catch((err) => {
  console.error('Bot error:', err);
});

// Start bot
bot.start();
console.log('🤖 RepoMap AI Agent started!');
```

### Conversation Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                     TELEGRAM AI AGENT FLOW                              │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  User Message                                                           │
│       │                                                                 │
│       ▼                                                                 │
│  ┌─────────────────┐                                                   │
│  │ Grammy Handler  │                                                   │
│  └────────┬────────┘                                                   │
│           │                                                             │
│           ▼                                                             │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                     Claude AI Agent                              │   │
│  │                                                                   │   │
│  │  Input: User message + Conversation history                      │   │
│  │                                                                   │   │
│  │  ┌─────────────────────────────────────────────────────────┐    │   │
│  │  │ Intent Detection:                                        │    │   │
│  │  │                                                          │    │   │
│  │  │ • Contains GitHub URL? ──────────► Tool: add_repo       │    │   │
│  │  │ • Asking to find/search? ────────► Tool: search_repos   │    │   │
│  │  │ • Asking about recent? ──────────► Tool: get_recent     │    │   │
│  │  │ • Wants details? ────────────────► Tool: get_detail     │    │   │
│  │  │ • Wants to tag? ─────────────────► Tool: update_tags    │    │   │
│  │  │ • General chat? ─────────────────► Direct response      │    │   │
│  │  └─────────────────────────────────────────────────────────┘    │   │
│  │                                                                   │   │
│  └───────────────────────────┬───────────────────────────────────────┘   │
│                              │                                           │
│              ┌───────────────┴───────────────┐                          │
│              │                               │                          │
│              ▼                               ▼                          │
│    ┌─────────────────┐            ┌─────────────────┐                  │
│    │   Tool Calls    │            │ Direct Response │                  │
│    │                 │            │                 │                  │
│    │ RepoMap API     │            │ "Hi! How can I  │                  │
│    │ ───────────────►│            │  help you?"     │                  │
│    │ Results         │            │                 │                  │
│    └────────┬────────┘            └────────┬────────┘                  │
│             │                              │                            │
│             └──────────────┬───────────────┘                           │
│                            │                                            │
│                            ▼                                            │
│                  ┌─────────────────┐                                   │
│                  │ Format Response │                                   │
│                  │ (Markdown)      │                                   │
│                  └────────┬────────┘                                   │
│                           │                                             │
│                           ▼                                             │
│                  ┌─────────────────┐                                   │
│                  │ Send to User    │                                   │
│                  │ Update History  │                                   │
│                  └─────────────────┘                                   │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

### Session Management

```typescript
// telegram-bot/session.ts

import { Bot, session } from 'grammy';
import { RedisAdapter } from '@grammyjs/storage-redis';
import Redis from 'ioredis';

// For production: Use Redis for persistent sessions
export function setupProductionSession(bot: Bot) {
  const redis = new Redis(process.env.REDIS_URL);
  
  bot.use(session({
    initial: () => ({ messages: [] }),
    storage: new RedisAdapter({ instance: redis })
  }));
}

// For development: In-memory sessions
export function setupDevSession(bot: Bot) {
  bot.use(session({
    initial: () => ({ messages: [] })
  }));
}
```

### Environment Variables (Updated)

```bash
# Telegram AI Agent
TELEGRAM_BOT_TOKEN=your_bot_token
REPOMAP_API_URL=http://localhost:3000
ANTHROPIC_API_KEY=sk-ant-...

# Optional: Redis for session persistence
REDIS_URL=redis://localhost:6379
```

### File Structure (Updated)

```
telegram-bot/
├── package.json
├── tsconfig.json
├── src/
│   ├── index.ts          # Main bot entry
│   ├── tools.ts          # Tool definitions
│   ├── prompts.ts        # System prompt
│   ├── session.ts        # Session management
│   └── utils.ts          # Helper functions
└── .env
```

---

## 14. Infrastructure & Deployment

### Vercel Configuration

```json
// vercel.json
{
  "framework": "nextjs",
  "buildCommand": "npm run build",
  "outputDirectory": ".next",
  "env": {
    "DATABASE_URL": "@database_url",
    "ANTHROPIC_API_KEY": "@anthropic_api_key",
    "VOYAGE_API_KEY": "@voyage_api_key"
  },
  "functions": {
    "app/api/**/*.ts": {
      "maxDuration": 30
    }
  }
}
```

### GitHub Actions CI/CD

```yaml
# .github/workflows/deploy.yml
name: Deploy

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm run lint
      - run: npm run type-check
      - run: npm run test

  deploy:
    needs: test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          vercel-args: '--prod'
```

---

## 15. Implementation Phases

### Phase 1: Foundation (Week 1)

**Goal**: Basic infrastructure and repo ingestion

- [ ] Initialize Next.js 14 project with App Router
- [ ] Setup Tailwind CSS
- [ ] Configure Supabase connection
- [ ] Run database migrations
- [ ] Implement GitHub API integration
- [ ] Create `/api/repos` POST endpoint
- [ ] Basic UI: Input field + submit button
- [ ] Test end-to-end: URL → Database

**Deliverable**: Can paste URL and save GitHub metadata to database

### Phase 2: AI Analysis (Week 2)

**Goal**: AI-powered analysis and tagging

- [ ] Integrate Claude API (Haiku)
- [ ] Implement analysis prompt
- [ ] Generate and store AI tags
- [ ] Integrate Voyage AI for embeddings
- [ ] Store embeddings in pgvector
- [ ] Update add-repo flow with analysis
- [ ] Show analysis results in UI

**Deliverable**: Repos are analyzed and tagged automatically

### Phase 3: Search & Browse (Week 3)

**Goal**: Find repos by search and browsing

- [ ] Implement semantic search with pgvector
- [ ] Implement tag-based filtering
- [ ] Create `/api/search` endpoint
- [ ] Build search UI with results
- [ ] Build repo list view with pagination
- [ ] Build repo detail view
- [ ] Tag cloud component

**Deliverable**: Can search and browse all indexed repos

### Phase 4: Polish & Extensions (Week 4)

**Goal**: Production-ready MVP

- [ ] Error handling and loading states
- [ ] Responsive design (mobile)
- [ ] Resync functionality
- [ ] Delete repo functionality
- [ ] Personal notes on repos
- [ ] Setup MCP server
- [ ] Test MCP with Claude Desktop

**Deliverable**: Polished MVP ready for dogfooding

### Phase 5: Telegram & Refinement (Week 5+)

**Goal**: Additional input channels

- [ ] Telegram bot implementation
- [ ] Quick add via Telegram
- [ ] Performance optimization
- [ ] Documentation

**Deliverable**: Complete MVP with Telegram support

---

## 16. File Structure

```
repomap/
├── app/                          # Next.js App Router
│   ├── layout.tsx
│   ├── page.tsx                 # Dashboard
│   ├── repos/
│   │   └── [id]/
│   │       └── page.tsx         # Repo detail
│   ├── search/
│   │   └── page.tsx
│   └── api/
│       ├── repos/
│       │   ├── route.ts         # GET, POST
│       │   ├── [id]/
│       │   │   └── route.ts     # GET, PATCH, DELETE
│       │   └── by-name/
│       │       └── [name]/
│       │           └── route.ts
│       ├── search/
│       │   └── route.ts
│       ├── tags/
│       │   └── route.ts
│       └── health/
│           └── route.ts
│
├── components/
│   ├── ui/                      # Base components
│   ├── repo-card.tsx
│   ├── repo-form.tsx
│   ├── search-bar.tsx
│   ├── search-results.tsx
│   ├── tag-cloud.tsx
│   └── header.tsx
│
├── lib/
│   ├── db/
│   │   ├── client.ts            # Supabase client
│   │   ├── repos.ts
│   │   ├── tags.ts
│   │   └── search.ts
│   ├── github/
│   │   └── api.ts
│   ├── ai/
│   │   ├── analyze-repo.ts
│   │   └── embeddings.ts
│   └── utils/
│       └── url.ts
│
├── types/
│   └── index.ts
│
├── mcp-server/                  # MCP Server
│   ├── package.json
│   └── src/
│       └── index.ts
│
├── telegram-bot/                # Telegram bot
│   ├── package.json
│   └── src/
│       └── index.ts
│
├── .env.local
├── .env.example
├── next.config.js
├── tailwind.config.js
├── tsconfig.json
├── package.json
└── README.md
```

---

## 17. Environment Variables

```bash
# .env.example

# Database (Supabase)
DATABASE_URL=
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_KEY=

# AI Services
ANTHROPIC_API_KEY=
VOYAGE_API_KEY=

# GitHub (optional, for higher rate limits)
GITHUB_TOKEN=

# App Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
MOCK_USER_ID=00000000-0000-0000-0000-000000000001

# Telegram Bot (optional)
TELEGRAM_BOT_TOKEN=

# MCP Server
REPOMAP_API_URL=http://localhost:3000
```

---

## 18. Testing Strategy

### Unit Tests

```typescript
// __tests__/lib/github/api.test.ts

import { parseGitHubUrl } from '@/lib/github/api';

describe('parseGitHubUrl', () => {
  it('parses standard GitHub URL', () => {
    const result = parseGitHubUrl('https://github.com/owner/repo');
    expect(result).toEqual({ owner: 'owner', name: 'repo' });
  });

  it('handles URL with trailing slash', () => {
    const result = parseGitHubUrl('https://github.com/owner/repo/');
    expect(result).toEqual({ owner: 'owner', name: 'repo' });
  });

  it('throws on invalid URL', () => {
    expect(() => parseGitHubUrl('https://gitlab.com/owner/repo')).toThrow();
  });
});
```

### E2E Tests (Playwright)

```typescript
// e2e/add-repo.spec.ts

import { test, expect } from '@playwright/test';

test.describe('Add Repository', () => {
  test('adds a GitHub repo successfully', async ({ page }) => {
    await page.goto('/');
    await page.fill('[data-testid="repo-url-input"]', 
      'https://github.com/anthropics/anthropic-cookbook');
    await page.click('[data-testid="add-repo-button"]');
    
    await expect(page.locator('[data-testid="repo-card"]'))
      .toContainText('anthropics/anthropic-cookbook', { timeout: 30000 });
  });
});
```

---

## Quick Start Commands

```bash
# 1. Clone and install
git clone <repo>
cd repomap
npm install

# 2. Setup environment
cp .env.example .env.local
# Edit .env.local with your keys

# 3. Setup Supabase database
npx supabase init
npx supabase db push

# 4. Run development
npm run dev

# 5. Deploy Cloudflare Worker (analysis)
cd worker && npm install && npx wrangler deploy

# 6. Run Telegram bot (separate terminal)
cd telegram-bot && npm install && npm run dev

# 7. Run MCP server (separate terminal)  
cd mcp-server && npm install && npm run dev
```

---

## Summary

### What We're Building

**RepoMap** - A decision recall system for developers to save, organize, and find GitHub repos by USE CASE.

### Key Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| **Tag Priority** | Use Cases > Problem Type > Domain | Users recall by "when to use", not by name |
| **Collection Model** | Personal tags = Collections | Simple, no separate table needed |
| **Analysis** | Background (async) | Don't block user, fast response |
| **Search** | Semantic (pgvector) | Natural language queries |
| **Telegram** | AI Agent (not commands) | Conversational, natural UX |

### Tech Stack Summary

```
Frontend:     Next.js 14 (Vercel)
Backend:      Next.js API Routes
Database:     Supabase (PostgreSQL + pgvector)
Background:   Cloudflare Workers Unbound
AI:           Claude API (Haiku) + Voyage AI
Telegram:     Grammy.js + Claude (AI Agent)
MCP:          @modelcontextprotocol/sdk
```

### Implementation Priority

```
Phase 1 (Week 1):   Foundation + Add Repo
Phase 2 (Week 2):   AI Analysis + Background Worker
Phase 3 (Week 3):   Search + Browse UI
Phase 4 (Week 4):   Polish + MCP
Phase 5 (Week 5+):  Telegram AI Agent
```

### Cost

**< $15/month** (mostly Claude API usage)

---

## Appendix: Environment Variables

```bash
# .env.example

# Supabase
DATABASE_URL=postgresql://...
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_KEY=eyJ...

# AI
ANTHROPIC_API_KEY=sk-ant-...
VOYAGE_API_KEY=voyage-...

# GitHub (optional, higher rate limits)
GITHUB_TOKEN=ghp_...

# Cloudflare Worker
CLOUDFLARE_WORKER_URL=https://repomap-analysis.xxx.workers.dev

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
MOCK_USER_ID=00000000-0000-0000-0000-000000000001

# Telegram (optional)
TELEGRAM_BOT_TOKEN=...
```

---

**Document Version**: 1.0 Final  
**Last Updated**: January 2026  
**Status**: ✅ Ready for Implementation

---

## How to Use This Document with Claude Code

1. **Share this document** with Claude Code
2. **Start with Phase 1** - ask Claude to initialize the project
3. **Reference specific sections** when implementing features
4. **Follow the file structure** defined in Section 16

Example prompts for Claude Code:

```
"Initialize the Next.js project based on the master plan"
"Create the database schema from Section 7"
"Implement the /api/repos endpoint from Section 8"
"Build the Cloudflare Worker for analysis from Section 6"
"Create the Telegram AI Agent from Section 13"
```

🚀 **Ready to build!**
