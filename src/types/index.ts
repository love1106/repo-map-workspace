/**
 * RepoMap TypeScript Types
 * Based on Section 7 of Master Plan - Data Models
 */

// Analysis status for background processing
export type AnalysisStatus = 'pending' | 'analyzing' | 'ready' | 'failed';

/**
 * Repo - Shared repository metadata + AI analysis
 * One repo record is shared across all users
 */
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
  ai_analysis_raw: Record<string, unknown> | null;
  
  // Analysis status (background job)
  analysis_status: AnalysisStatus;
  analysis_error: string | null;
  
  // Metadata
  first_indexed_by: string | null;
  first_indexed_at: string;
  last_synced_at: string;
  created_at: string;
  updated_at: string;
}

/**
 * User's personal data for a repo
 * Personal tags = Collections (no separate table needed)
 */
export interface UserRepoTags {
  id: string;
  user_id: string;
  repo_id: string;
  
  // Personal tags = Collections
  // e.g., ["my-auth-tools", "daily-driver", "try-later"]
  personal_tags: string[];
  personal_usecases: string[];
  notes: string | null;
  is_favorite: boolean;
  is_private: boolean;
  added_at: string;
  updated_at: string;
}

/**
 * Combined: Repo + User's personal data
 */
export interface RepoWithUserData extends Repo {
  personal_tags: string[];
  personal_usecases: string[];
  notes: string | null;
  is_favorite: boolean;
  added_at: string;
}

/**
 * AI Analysis result from Claude
 */
export interface AIAnalysisResult {
  problem_solved: string;
  predicted_usecases: string[];   // #1 PRIORITY
  problem_type_tags: string[];    // #2
  domain_tags: string[];          // #3
  summary: string;
}

/**
 * Search result with similarity score
 */
export interface SearchResult {
  repo: RepoWithUserData;
  similarity_score?: number;
  matched_usecases?: string[];
}

/**
 * Search parameters
 */
export interface SearchParams {
  query: string;
  user_id: string;
  filter_tag?: string;      // Filter by personal tag (= collection)
  limit?: number;
}

/**
 * User's collections = grouped by personal tags
 */
export interface UserCollection {
  tag_name: string;
  repo_count: number;
}

/**
 * GitHub API response types
 */
export interface GitHubRepoResponse {
  id: number;
  name: string;
  full_name: string;
  owner: {
    login: string;
  };
  description: string | null;
  html_url: string;
  homepage: string | null;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  topics: string[];
  default_branch: string;
  license: {
    spdx_id: string;
  } | null;
}

/**
 * Input for creating a new repo
 */
export interface CreateRepoInput {
  github_url: string;
  personal_tags?: string[];
}

/**
 * Input for updating user repo tags
 */
export interface UpdateRepoTagsInput {
  personal_tags?: string[];
  personal_usecases?: string[];
  notes?: string;
  is_favorite?: boolean;
  is_private?: boolean;
}
