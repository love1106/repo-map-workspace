import { NextRequest, NextResponse } from 'next/server';
import { getUserTags } from '@/lib/db/repos';
import { supabase } from '@/lib/db/client';

const MOCK_USER_ID = process.env.MOCK_USER_ID || '00000000-0000-0000-0000-000000000001';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const tagType = searchParams.get('type') || 'all';
    const limit = parseInt(searchParams.get('limit') || '20', 10);

    if (tagType === 'personal') {
      const tags = await getUserTags(MOCK_USER_ID);
      return NextResponse.json({ tags: tags.slice(0, limit), type: 'personal' });
    }

    const { data: repos, error } = await supabase
      .from('repos')
      .select('ai_predicted_usecases, ai_problem_type_tags, ai_domain_tags')
      .eq('analysis_status', 'ready');

    if (error) {
      throw new Error(`Failed to fetch tags: ${error.message}`);
    }

    const tagCounts = new Map<string, { count: number; type: string }>();

    for (const repo of repos || []) {
      if (tagType === 'all' || tagType === 'usecase') {
        for (const tag of repo.ai_predicted_usecases || []) {
          const existing = tagCounts.get(tag) || { count: 0, type: 'usecase' };
          tagCounts.set(tag, { count: existing.count + 1, type: 'usecase' });
        }
      }

      if (tagType === 'all' || tagType === 'problem_type') {
        for (const tag of repo.ai_problem_type_tags || []) {
          const existing = tagCounts.get(tag) || { count: 0, type: 'problem_type' };
          tagCounts.set(tag, { count: existing.count + 1, type: 'problem_type' });
        }
      }

      if (tagType === 'all' || tagType === 'domain') {
        for (const tag of repo.ai_domain_tags || []) {
          const existing = tagCounts.get(tag) || { count: 0, type: 'domain' };
          tagCounts.set(tag, { count: existing.count + 1, type: 'domain' });
        }
      }
    }

    const tags = Array.from(tagCounts.entries())
      .map(([tag_name, { count, type }]) => ({ tag_name, usage_count: count, type }))
      .sort((a, b) => b.usage_count - a.usage_count)
      .slice(0, limit);

    return NextResponse.json({ tags, type: tagType });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
