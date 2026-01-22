import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { fetchFullRepoData, normalizeGitHubUrl } from '@/lib/github/api';
import { 
  createRepo, 
  getRepoByGitHubUrl, 
  getUserRepos, 
  addRepoToUserCollection 
} from '@/lib/db/repos';

const MOCK_USER_ID = process.env.MOCK_USER_ID || '00000000-0000-0000-0000-000000000001';
const WORKER_URL = process.env.CLOUDFLARE_WORKER_URL;

const CreateRepoSchema = z.object({
  github_url: z.string().url().refine(
    (url) => url.includes('github.com'),
    'Must be a GitHub URL'
  ),
  personal_tags: z.array(z.string()).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = CreateRepoSchema.parse(body);
    
    const normalizedUrl = normalizeGitHubUrl(validated.github_url);
    
    const existingRepo = await getRepoByGitHubUrl(normalizedUrl);
    
    if (existingRepo) {
      await addRepoToUserCollection(
        MOCK_USER_ID,
        existingRepo.id,
        validated.personal_tags || []
      );
      
      return NextResponse.json({
        ...existingRepo,
        message: 'Repo already indexed. Added to your collection.',
      });
    }
    
    const githubData = await fetchFullRepoData(normalizedUrl);
    const repo = await createRepo(githubData);
    
    await addRepoToUserCollection(
      MOCK_USER_ID,
      repo.id,
      validated.personal_tags || []
    );
    
    if (WORKER_URL) {
      fetch(WORKER_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ repo_id: repo.id }),
      }).catch(console.error);
    }
    
    return NextResponse.json(
      {
        ...repo,
        message: 'Repo added! Analysis in progress...',
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request', details: error.issues },
        { status: 400 }
      );
    }
    
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const filterTag = searchParams.get('tag') || undefined;
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);
    
    const repos = await getUserRepos(MOCK_USER_ID, {
      filterTag,
      limit: Math.min(limit, 100),
      offset,
    });
    
    return NextResponse.json({ repos, count: repos.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
