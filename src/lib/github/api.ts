import type { GitHubRepoResponse } from '@/types';

const GITHUB_API_BASE = 'https://api.github.com';

interface ParsedGitHubUrl {
  owner: string;
  name: string;
}

export function parseGitHubUrl(url: string): ParsedGitHubUrl {
  const urlObj = new URL(url);
  
  if (urlObj.hostname !== 'github.com' && urlObj.hostname !== 'www.github.com') {
    throw new Error('Invalid GitHub URL: must be a github.com URL');
  }
  
  const pathParts = urlObj.pathname.split('/').filter(Boolean);
  
  if (pathParts.length < 2) {
    throw new Error('Invalid GitHub URL: must be in format github.com/owner/repo');
  }
  
  return {
    owner: pathParts[0],
    name: pathParts[1],
  };
}

export function normalizeGitHubUrl(url: string): string {
  const { owner, name } = parseGitHubUrl(url);
  return `https://github.com/${owner}/${name}`;
}

async function githubFetch<T>(path: string): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github.v3+json',
    'User-Agent': 'RepoMap',
  };
  
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `token ${process.env.GITHUB_TOKEN}`;
  }
  
  const response = await fetch(`${GITHUB_API_BASE}${path}`, { headers });
  
  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('Repository not found');
    }
    if (response.status === 403) {
      throw new Error('GitHub API rate limit exceeded');
    }
    throw new Error(`GitHub API error: ${response.status}`);
  }
  
  return response.json();
}

export async function fetchRepoMetadata(owner: string, name: string): Promise<GitHubRepoResponse> {
  return githubFetch<GitHubRepoResponse>(`/repos/${owner}/${name}`);
}

export async function fetchRepoLanguages(owner: string, name: string): Promise<Record<string, number>> {
  return githubFetch<Record<string, number>>(`/repos/${owner}/${name}/languages`);
}

export async function fetchRepoReadme(owner: string, name: string): Promise<string | null> {
  try {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github.v3.raw',
      'User-Agent': 'RepoMap',
    };
    
    if (process.env.GITHUB_TOKEN) {
      headers.Authorization = `token ${process.env.GITHUB_TOKEN}`;
    }
    
    const response = await fetch(`${GITHUB_API_BASE}/repos/${owner}/${name}/readme`, { headers });
    
    if (!response.ok) {
      return null;
    }
    
    const text = await response.text();
    return text.slice(0, 50000);
  } catch {
    return null;
  }
}

export interface GitHubRepoData {
  github_id: number;
  owner: string;
  name: string;
  full_name: string;
  description: string | null;
  github_url: string;
  homepage_url: string | null;
  stars_count: number;
  forks_count: number;
  languages: Record<string, number>;
  github_topics: string[];
  default_branch: string;
  license: string | null;
  readme_content: string | null;
}

export async function fetchFullRepoData(githubUrl: string): Promise<GitHubRepoData> {
  const { owner, name } = parseGitHubUrl(githubUrl);
  
  const [metadata, languages, readme] = await Promise.all([
    fetchRepoMetadata(owner, name),
    fetchRepoLanguages(owner, name),
    fetchRepoReadme(owner, name),
  ]);
  
  return {
    github_id: metadata.id,
    owner: metadata.owner.login,
    name: metadata.name,
    full_name: metadata.full_name,
    description: metadata.description,
    github_url: normalizeGitHubUrl(githubUrl),
    homepage_url: metadata.homepage,
    stars_count: metadata.stargazers_count,
    forks_count: metadata.forks_count,
    languages,
    github_topics: metadata.topics || [],
    default_branch: metadata.default_branch,
    license: metadata.license?.spdx_id || null,
    readme_content: readme,
  };
}
