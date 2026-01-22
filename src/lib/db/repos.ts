import { supabase } from './client';
import type { Repo, RepoWithUserData, UserRepoTags } from '@/types';
import type { GitHubRepoData } from '@/lib/github/api';

const MOCK_USER_ID = process.env.MOCK_USER_ID || '00000000-0000-0000-0000-000000000001';

export async function getRepoByGitHubUrl(githubUrl: string): Promise<Repo | null> {
  const { data, error } = await supabase
    .from('repos')
    .select('*')
    .eq('github_url', githubUrl)
    .single();
    
  if (error || !data) {
    return null;
  }
  
  return data as Repo;
}

export async function getRepoById(id: string): Promise<Repo | null> {
  const { data, error } = await supabase
    .from('repos')
    .select('*')
    .eq('id', id)
    .single();
    
  if (error || !data) {
    return null;
  }
  
  return data as Repo;
}

export async function getRepoByFullName(fullName: string): Promise<Repo | null> {
  const { data, error } = await supabase
    .from('repos')
    .select('*')
    .eq('full_name', fullName)
    .single();
    
  if (error || !data) {
    return null;
  }
  
  return data as Repo;
}

export async function createRepo(githubData: GitHubRepoData): Promise<Repo> {
  const { data, error } = await supabase
    .from('repos')
    .insert({
      ...githubData,
      analysis_status: 'pending',
      first_indexed_by: MOCK_USER_ID,
    })
    .select()
    .single();
    
  if (error) {
    throw new Error(`Failed to create repo: ${error.message}`);
  }
  
  return data as Repo;
}

export async function updateRepoAnalysis(
  repoId: string,
  analysis: {
    ai_problem_solved: string;
    ai_predicted_usecases: string[];
    ai_problem_type_tags: string[];
    ai_domain_tags: string[];
    ai_summary: string;
    ai_analysis_raw?: Record<string, unknown>;
    embedding?: number[];
    analysis_status: 'ready' | 'failed';
    analysis_error?: string;
  }
): Promise<Repo> {
  const { data, error } = await supabase
    .from('repos')
    .update(analysis)
    .eq('id', repoId)
    .select()
    .single();
    
  if (error) {
    throw new Error(`Failed to update repo analysis: ${error.message}`);
  }
  
  return data as Repo;
}

export async function addRepoToUserCollection(
  userId: string,
  repoId: string,
  personalTags: string[] = []
): Promise<UserRepoTags> {
  const existing = await supabase
    .from('user_repo_tags')
    .select('*')
    .eq('user_id', userId)
    .eq('repo_id', repoId)
    .single();
    
  if (existing.data) {
    const mergedTags = [...new Set([...existing.data.personal_tags, ...personalTags])];
    const { data, error } = await supabase
      .from('user_repo_tags')
      .update({ personal_tags: mergedTags })
      .eq('id', existing.data.id)
      .select()
      .single();
      
    if (error) throw new Error(`Failed to update user tags: ${error.message}`);
    return data as UserRepoTags;
  }
  
  const { data, error } = await supabase
    .from('user_repo_tags')
    .insert({
      user_id: userId,
      repo_id: repoId,
      personal_tags: personalTags,
    })
    .select()
    .single();
    
  if (error) {
    throw new Error(`Failed to add repo to collection: ${error.message}`);
  }
  
  return data as UserRepoTags;
}

export async function getUserRepos(
  userId: string,
  options: {
    filterTag?: string;
    limit?: number;
    offset?: number;
  } = {}
): Promise<RepoWithUserData[]> {
  const { filterTag, limit = 20, offset = 0 } = options;
  
  let query = supabase
    .from('user_repo_tags')
    .select(`
      id,
      personal_tags,
      personal_usecases,
      notes,
      is_favorite,
      added_at,
      repos (*)
    `)
    .eq('user_id', userId)
    .order('added_at', { ascending: false })
    .range(offset, offset + limit - 1);
    
  if (filterTag) {
    query = query.contains('personal_tags', [filterTag]);
  }
  
  const { data, error } = await query;
  
  if (error) {
    throw new Error(`Failed to get user repos: ${error.message}`);
  }
  
  return (data || []).map((item) => ({
    ...(item.repos as unknown as Repo),
    personal_tags: item.personal_tags,
    personal_usecases: item.personal_usecases,
    notes: item.notes,
    is_favorite: item.is_favorite,
    added_at: item.added_at,
  }));
}

export async function updateUserRepoTags(
  userId: string,
  repoId: string,
  updates: {
    personal_tags?: string[];
    personal_usecases?: string[];
    notes?: string;
    is_favorite?: boolean;
    is_private?: boolean;
  }
): Promise<UserRepoTags> {
  const { data, error } = await supabase
    .from('user_repo_tags')
    .update(updates)
    .eq('user_id', userId)
    .eq('repo_id', repoId)
    .select()
    .single();
    
  if (error) {
    throw new Error(`Failed to update repo tags: ${error.message}`);
  }
  
  return data as UserRepoTags;
}

export async function removeRepoFromCollection(userId: string, repoId: string): Promise<void> {
  const { error } = await supabase
    .from('user_repo_tags')
    .delete()
    .eq('user_id', userId)
    .eq('repo_id', repoId);
    
  if (error) {
    throw new Error(`Failed to remove repo: ${error.message}`);
  }
}

export async function getUserTags(userId: string): Promise<{ tag_name: string; repo_count: number }[]> {
  const { data, error } = await supabase.rpc('get_user_tags', { for_user_id: userId });
  
  if (error) {
    throw new Error(`Failed to get user tags: ${error.message}`);
  }
  
  return data || [];
}
