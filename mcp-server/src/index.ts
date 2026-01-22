import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

const API_BASE_URL = process.env.REPOMAP_API_URL || 'http://localhost:3000';

interface SearchResult {
  repo: {
    full_name: string;
    description: string | null;
    stars_count: number;
    ai_predicted_usecases: string[];
    ai_domain_tags: string[];
    ai_problem_solved: string | null;
  };
  similarity_score?: number;
}

interface TagResult {
  tag_name: string;
  usage_count: number;
}

const server = new Server({ name: 'repomap-mcp', version: '1.0.0' }, { capabilities: { tools: {} } });

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'search_repos',
      description: 'Search indexed GitHub repositories by use case, domain, or problem type.',
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Natural language query. Example: "authentication library with OAuth"' },
          tags: { type: 'array', items: { type: 'string' }, description: 'Optional: Filter by specific tags' },
          limit: { type: 'number', description: 'Number of results (default: 5, max: 20)' },
        },
        required: ['query'],
      },
    },
    {
      name: 'get_repo_detail',
      description: 'Get detailed information about a specific indexed repository.',
      inputSchema: {
        type: 'object',
        properties: { repo_name: { type: 'string', description: 'Full repository name: "owner/repo"' } },
        required: ['repo_name'],
      },
    },
    {
      name: 'list_repos_by_tag',
      description: 'List all indexed repositories with a specific tag.',
      inputSchema: {
        type: 'object',
        properties: {
          tag: { type: 'string', description: 'Tag to filter by' },
          limit: { type: 'number', description: 'Results limit (default: 10)' },
        },
        required: ['tag'],
      },
    },
    {
      name: 'get_popular_tags',
      description: 'Get list of popular tags in the repository index.',
      inputSchema: {
        type: 'object',
        properties: {
          type: { type: 'string', enum: ['domain', 'problem_type', 'usecase', 'all'], description: 'Type of tags to retrieve' },
          limit: { type: 'number', description: 'Number of tags (default: 20)' },
        },
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'search_repos': {
        const { query, tags, limit = 5 } = args as { query: string; tags?: string[]; limit?: number };
        const params = new URLSearchParams({ q: query, limit: String(Math.min(limit, 20)) });
        if (tags?.length) params.set('tags', tags.join(','));

        const response = await fetch(`${API_BASE_URL}/api/search?${params}`);
        const data = (await response.json()) as { results: SearchResult[] };
        return { content: [{ type: 'text', text: formatSearchResults(data.results) }] };
      }

      case 'get_repo_detail': {
        const { repo_name } = args as { repo_name: string };
        const response = await fetch(`${API_BASE_URL}/api/repos/by-name/${encodeURIComponent(repo_name)}`);
        if (!response.ok) {
          return { content: [{ type: 'text', text: `Repository "${repo_name}" not found.` }] };
        }
        const repo = await response.json();
        return { content: [{ type: 'text', text: formatRepoDetail(repo) }] };
      }

      case 'list_repos_by_tag': {
        const { tag, limit = 10 } = args as { tag: string; limit?: number };
        const response = await fetch(`${API_BASE_URL}/api/search?tags=${encodeURIComponent(tag)}&limit=${limit}`);
        const data = (await response.json()) as { results: SearchResult[] };
        return { content: [{ type: 'text', text: formatSearchResults(data.results) }] };
      }

      case 'get_popular_tags': {
        const { type = 'all', limit = 20 } = args as { type?: string; limit?: number };
        const response = await fetch(`${API_BASE_URL}/api/tags?type=${type}&limit=${limit}`);
        const data = (await response.json()) as { tags: TagResult[] };
        return { content: [{ type: 'text', text: formatTags(data.tags) }] };
      }

      default:
        return { content: [{ type: 'text', text: `Unknown tool: ${name}` }], isError: true };
    }
  } catch (error) {
    return { content: [{ type: 'text', text: `Error: ${error}` }], isError: true };
  }
});

function formatSearchResults(results: SearchResult[]): string {
  if (!results.length) return 'No repositories found.';
  return results
    .map((r, i) => {
      const repo = r.repo;
      const score = r.similarity_score ? ` (${Math.round(r.similarity_score * 100)}% match)` : '';
      return `${i + 1}. **${repo.full_name}**${score}\n   Stars: ${repo.stars_count} | Tags: ${repo.ai_domain_tags.join(', ')}\n   Problem: ${repo.ai_problem_solved || 'N/A'}\n   URL: https://github.com/${repo.full_name}`;
    })
    .join('\n\n');
}

function formatRepoDetail(repo: {
  full_name: string;
  stars_count: number;
  languages: Record<string, number>;
  ai_problem_solved: string | null;
  ai_domain_tags: string[];
  ai_problem_type_tags: string[];
  ai_predicted_usecases: string[];
}): string {
  return `# ${repo.full_name}
Stars: ${repo.stars_count} | Languages: ${Object.keys(repo.languages || {}).join(', ')}

## Problem Solved
${repo.ai_problem_solved || 'N/A'}

## Tags
Domain: ${repo.ai_domain_tags?.join(', ') || 'N/A'}
Type: ${repo.ai_problem_type_tags?.join(', ') || 'N/A'}
Use Cases: ${repo.ai_predicted_usecases?.join(', ') || 'N/A'}

URL: https://github.com/${repo.full_name}`;
}

function formatTags(tags: TagResult[]): string {
  return tags.map((t) => `- ${t.tag_name} (${t.usage_count} repos)`).join('\n');
}

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('RepoMap MCP Server running');
}

main().catch(console.error);
