import { supabase } from './client';
import { generateQueryEmbedding } from '@/lib/ai/embeddings';
import type { SearchResult, RepoWithUserData } from '@/types';

const MOCK_USER_ID = process.env.MOCK_USER_ID || '00000000-0000-0000-0000-000000000001';

export async function searchReposSemantic(
  query: string,
  options: {
    userId?: string;
    filterTag?: string;
    limit?: number;
    threshold?: number;
  } = {}
): Promise<SearchResult[]> {
  const { userId = MOCK_USER_ID, limit = 10, threshold = 0.5 } = options;

  const embedding = await generateQueryEmbedding(query);

  const { data, error } = await supabase.rpc('search_user_repos', {
    query_embedding: `[${embedding.join(',')}]`,
    for_user_id: userId,
    match_threshold: threshold,
    match_count: limit,
  });

  if (error) {
    throw new Error(`Semantic search failed: ${error.message}`);
  }

  return (data || []).map((item: {
    id: string;
    full_name: string;
    description: string;
    stars_count: number;
    ai_predicted_usecases: string[];
    personal_tags: string[];
    similarity: number;
  }) => ({
    repo: {
      id: item.id,
      full_name: item.full_name,
      description: item.description,
      stars_count: item.stars_count,
      ai_predicted_usecases: item.ai_predicted_usecases,
      personal_tags: item.personal_tags,
    } as unknown as RepoWithUserData,
    similarity_score: item.similarity,
  }));
}

export async function searchReposExact(
  query: string,
  options: {
    userId?: string;
    filterTag?: string;
    limit?: number;
  } = {}
): Promise<SearchResult[]> {
  const { userId = MOCK_USER_ID, filterTag, limit = 20 } = options;

  let repoQuery = supabase
    .from('user_repo_tags')
    .select(
      `
      repos!inner (
        id,
        full_name,
        description,
        stars_count,
        ai_predicted_usecases,
        ai_problem_type_tags,
        ai_domain_tags,
        ai_problem_solved,
        analysis_status
      ),
      personal_tags,
      personal_usecases,
      notes,
      is_favorite,
      added_at
    `
    )
    .eq('user_id', userId)
    .limit(limit);

  if (filterTag) {
    repoQuery = repoQuery.contains('personal_tags', [filterTag]);
  }

  const { data, error } = await repoQuery;

  if (error) {
    throw new Error(`Search failed: ${error.message}`);
  }

  const lowerQuery = query.toLowerCase();
  const filtered = (data || []).filter((item) => {
    const repo = item.repos as unknown as {
      full_name: string;
      description: string | null;
      ai_predicted_usecases: string[];
      ai_problem_type_tags: string[];
      ai_domain_tags: string[];
      ai_problem_solved: string | null;
    };
    
    const searchableText = [
      repo.full_name,
      repo.description,
      ...(repo.ai_predicted_usecases || []),
      ...(repo.ai_problem_type_tags || []),
      ...(repo.ai_domain_tags || []),
      repo.ai_problem_solved,
      ...(item.personal_tags || []),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    return searchableText.includes(lowerQuery);
  });

  return filtered.map((item) => ({
    repo: {
      ...(item.repos as unknown as RepoWithUserData),
      personal_tags: item.personal_tags,
      personal_usecases: item.personal_usecases,
      notes: item.notes,
      is_favorite: item.is_favorite,
      added_at: item.added_at,
    },
    similarity_score: undefined,
  }));
}
