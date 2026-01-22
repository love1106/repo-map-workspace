'use client';

import { useState, useCallback } from 'react';
import { AddRepoForm } from '@/components/add-repo-form';
import { SearchBar } from '@/components/search-bar';
import { RepoList } from '@/components/repo-list';

export default function Home() {
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleRepoAdded = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="sticky top-0 z-10 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-md">
        <div className="mx-auto max-w-4xl px-6 py-4">
          <h1 className="text-2xl font-bold text-cyan-400">RepoMap</h1>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-8">
        <section className="space-y-4">
          <SearchBar />
          <AddRepoForm onSuccess={handleRepoAdded} />
        </section>

        <section className="mt-8">
          <h2 className="mb-4 text-lg font-semibold text-zinc-300">Your Repos</h2>
          <RepoList refreshTrigger={refreshTrigger} />
        </section>
      </main>
    </div>
  );
}
