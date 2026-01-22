'use client';

import type { RepoWithUserData, AnalysisStatus } from '@/types';

interface RepoCardProps {
  repo: RepoWithUserData;
}

const statusConfig: Record<AnalysisStatus, { label: string; color: string }> = {
  pending: { label: 'Pending', color: 'bg-amber-500/20 text-amber-400' },
  analyzing: { label: 'Analyzing...', color: 'bg-cyan-500/20 text-cyan-400' },
  ready: { label: 'Ready', color: 'bg-emerald-500/20 text-emerald-400' },
  failed: { label: 'Failed', color: 'bg-red-500/20 text-red-400' },
};

export function RepoCard({ repo }: RepoCardProps) {
  const status = statusConfig[repo.analysis_status] || statusConfig.pending;

  return (
    <div className="group rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 transition-all hover:border-zinc-700 hover:bg-zinc-900">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <a
            href={repo.github_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-lg font-semibold text-zinc-100 hover:text-cyan-400 transition-colors"
          >
            {repo.full_name}
          </a>
          {repo.description && (
            <p className="mt-1 text-sm text-zinc-400 line-clamp-2">{repo.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2 text-zinc-400">
          <span className="text-yellow-400">★</span>
          <span className="text-sm font-medium">{repo.stars_count.toLocaleString()}</span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {repo.ai_domain_tags?.slice(0, 4).map((tag) => (
          <span key={tag} className="rounded-full bg-violet-500/20 px-3 py-1 text-xs text-violet-300">
            {tag}
          </span>
        ))}
      </div>

      {repo.ai_predicted_usecases && repo.ai_predicted_usecases.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {repo.ai_predicted_usecases.slice(0, 3).map((usecase) => (
            <span key={usecase} className="rounded-full bg-teal-500/20 px-3 py-1 text-xs text-teal-300">
              {usecase}
            </span>
          ))}
        </div>
      )}

      <div className="mt-4 flex items-center justify-between">
        {repo.personal_tags && repo.personal_tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {repo.personal_tags.slice(0, 3).map((tag) => (
              <span key={tag} className="rounded-full bg-zinc-700 px-2 py-0.5 text-xs text-zinc-300">
                #{tag}
              </span>
            ))}
          </div>
        )}
        <span className={`ml-auto rounded-full px-2 py-0.5 text-xs ${status.color}`}>
          {status.label}
        </span>
      </div>
    </div>
  );
}
