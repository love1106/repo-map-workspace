import type Anthropic from '@anthropic-ai/sdk';

export const AGENT_TOOLS: Anthropic.Tool[] = [
  {
    name: 'add_repo',
    description: 'Add a GitHub repository to the index. Use when user shares a GitHub URL or asks to save/add a repo.',
    input_schema: {
      type: 'object' as const,
      properties: {
        github_url: { type: 'string', description: 'The GitHub repository URL' },
        personal_tags: { type: 'array', items: { type: 'string' }, description: 'Optional personal tags the user wants to add' },
      },
      required: ['github_url'],
    },
  },
  {
    name: 'search_repos',
    description: 'Search indexed repositories by use case, problem, or domain. Use when user asks to find repos for a specific purpose.',
    input_schema: {
      type: 'object' as const,
      properties: {
        query: { type: 'string', description: 'Natural language search query describing what user is looking for' },
        tags: { type: 'array', items: { type: 'string' }, description: 'Optional tags to filter by' },
        limit: { type: 'number', description: 'Number of results (default: 5)' },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_recent_repos',
    description: 'Get recently indexed repositories. Use when user asks about recent additions or wants to see their latest repos.',
    input_schema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'Number of repos to return (default: 5, max: 10)' },
      },
    },
  },
  {
    name: 'get_repo_detail',
    description: 'Get detailed information about a specific repository. Use when user asks for more details about a repo.',
    input_schema: {
      type: 'object' as const,
      properties: {
        repo_name: { type: 'string', description: 'Full repository name (owner/repo)' },
      },
      required: ['repo_name'],
    },
  },
  {
    name: 'update_repo_tags',
    description: 'Add or update personal tags for a repository. Use when user wants to tag or organize a repo.',
    input_schema: {
      type: 'object' as const,
      properties: {
        repo_name: { type: 'string', description: 'Full repository name (owner/repo)' },
        personal_tags: { type: 'array', items: { type: 'string' }, description: 'Tags to add' },
        notes: { type: 'string', description: 'Optional notes about the repo' },
      },
      required: ['repo_name'],
    },
  },
  {
    name: 'list_tags',
    description: 'List popular tags in the index. Use when user wants to browse by tags or see what categories exist.',
    input_schema: {
      type: 'object' as const,
      properties: {
        type: { type: 'string', enum: ['domain', 'problem_type', 'usecase', 'all'], description: 'Type of tags to list' },
        limit: { type: 'number', description: 'Number of tags (default: 20)' },
      },
    },
  },
];
