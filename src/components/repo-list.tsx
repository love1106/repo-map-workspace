'use client';

import { useEffect, useState, useCallback } from 'react';
import { RepoCard } from './repo-card';
import type { RepoWithUserData } from '@/types';

interface RepoListProps {
  refreshTrigger?: number;
}

export function RepoList({ refreshTrigger }: RepoListProps) {
  const [repos, setRepos] = useState<RepoWithUserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRepos = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/repos');
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to fetch repos');
      }

      setRepos(data.repos || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRepos();
  }, [fetchRepos, refreshTrigger]);

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
            <div className="h-5 w-48 rounded bg-zinc-800" />
            <div className="mt-2 h-4 w-full rounded bg-zinc-800" />
            <div className="mt-4 flex gap-2">
              <div className="h-6 w-16 rounded-full bg-zinc-800" />
              <div className="h-6 w-20 rounded-full bg-zinc-800" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-900/50 bg-red-950/20 p-6 text-center">
        <p className="text-red-400">{error}</p>
        <button
          onClick={fetchRepos}
          className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-500"
        >
          Retry
        </button>
      </div>
    );
  }

  if (repos.length === 0) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-12 text-center">
        <p className="text-zinc-400">No repos yet. Add your first GitHub repository above!</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {repos.map((repo) => (
        <RepoCard key={repo.id} repo={repo} />
      ))}
    </div>
  );
}
