import { NextRequest, NextResponse } from 'next/server';
import { searchReposSemantic, searchReposExact } from '@/lib/db/search';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');
    const filterTag = searchParams.get('tag') || undefined;
    const limit = parseInt(searchParams.get('limit') || '10', 10);
    const searchType = searchParams.get('type') || 'semantic';

    if (!query) {
      return NextResponse.json({ error: 'Query parameter "q" is required' }, { status: 400 });
    }

    let results;

    if (searchType === 'exact') {
      results = await searchReposExact(query, { filterTag, limit });
    } else {
      try {
        results = await searchReposSemantic(query, { filterTag, limit });
      } catch {
        results = await searchReposExact(query, { filterTag, limit });
      }
    }

    return NextResponse.json({
      results,
      total: results.length,
      query,
      type: searchType,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
