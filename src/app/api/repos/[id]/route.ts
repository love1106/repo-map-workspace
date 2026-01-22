import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { 
  getRepoById, 
  updateUserRepoTags, 
  removeRepoFromCollection 
} from '@/lib/db/repos';

const MOCK_USER_ID = process.env.MOCK_USER_ID || '00000000-0000-0000-0000-000000000001';

const UpdateRepoSchema = z.object({
  personal_tags: z.array(z.string()).optional(),
  personal_usecases: z.array(z.string()).optional(),
  notes: z.string().optional(),
  is_favorite: z.boolean().optional(),
  is_private: z.boolean().optional(),
});

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;
    const repo = await getRepoById(id);
    
    if (!repo) {
      return NextResponse.json({ error: 'Repo not found' }, { status: 404 });
    }
    
    return NextResponse.json(repo);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const validated = UpdateRepoSchema.parse(body);
    
    const repo = await getRepoById(id);
    if (!repo) {
      return NextResponse.json({ error: 'Repo not found' }, { status: 404 });
    }
    
    const updated = await updateUserRepoTags(MOCK_USER_ID, id, validated);
    
    return NextResponse.json(updated);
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

export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;
    await removeRepoFromCollection(MOCK_USER_ID, id);
    
    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
