import Anthropic from '@anthropic-ai/sdk';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

export interface Env {
  ANTHROPIC_API_KEY: string;
  VOYAGE_API_KEY: string;
  SUPABASE_URL: string;
  SUPABASE_SERVICE_KEY: string;
}

interface Repo {
  id: string;
  owner: string;
  name: string;
  description: string | null;
  readme_content: string | null;
  stars_count: number;
  languages: Record<string, number>;
  github_topics: string[];
}

interface AnalysisResult {
  problem_solved: string;
  predicted_usecases: string[];
  problem_type_tags: string[];
  domain_tags: string[];
  summary: string;
}

const ANALYSIS_PROMPT = `You are an expert software analyst. Analyze this GitHub repository and extract structured information for a developer knowledge base.

## Repository Information

**Repository**: {owner}/{name}
**Description**: {description}
**Stars**: {stars_count}
**Languages**: {languages}
**GitHub Topics**: {topics}

## README Content

{readme_content}

---

## Your Task

Analyze this repository and provide:

### 1. Problem Solved (2-3 sentences)
### 2. PREDICTED USE CASES (5-8 items, format: verb-ing + noun, e.g., "building-chat-ui")
### 3. Problem Type Tags (2-4 tags)
### 4. Domain Tags (3-5 tags)
### 5. Summary (1 paragraph)

Respond ONLY with valid JSON:

{
  "problem_solved": "...",
  "predicted_usecases": ["building-x", "handling-y", ...],
  "problem_type_tags": ["..."],
  "domain_tags": ["..."],
  "summary": "..."
}`;

function buildPrompt(repo: Repo): string {
  const languagesStr =
    Object.entries(repo.languages || {})
      .map(([lang, bytes]) => `${lang} (${bytes} bytes)`)
      .join(', ') || 'Not specified';

  const topicsStr = (repo.github_topics || []).join(', ') || 'None';
  const readmeContent = repo.readme_content?.slice(0, 15000) || 'No README available';

  return ANALYSIS_PROMPT.replace('{owner}', repo.owner)
    .replace('{name}', repo.name)
    .replace('{description}', repo.description || 'No description')
    .replace('{stars_count}', String(repo.stars_count))
    .replace('{languages}', languagesStr)
    .replace('{topics}', topicsStr)
    .replace('{readme_content}', readmeContent);
}

async function analyzeWithClaude(repo: Repo, apiKey: string): Promise<AnalysisResult> {
  const anthropic = new Anthropic({ apiKey });
  const prompt = buildPrompt(repo);

  const response = await anthropic.messages.create({
    model: 'claude-3-haiku-20240307',
    max_tokens: 1024,
    messages: [{ role: 'user', content: prompt }],
  });

  const content = response.content[0];
  if (content.type !== 'text') {
    throw new Error('Unexpected response type');
  }

  const jsonMatch = content.text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('No JSON found in response');
  }

  return JSON.parse(jsonMatch[0]) as AnalysisResult;
}

async function generateEmbedding(text: string, apiKey: string): Promise<number[]> {
  const response = await fetch('https://api.voyageai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'voyage-2',
      input: text,
      input_type: 'document',
    }),
  });

  if (!response.ok) {
    throw new Error(`Voyage API error: ${response.status}`);
  }

  const data = await response.json() as { data: Array<{ embedding: number[] }> };
  return data.data[0].embedding;
}

function buildEmbeddingText(repo: Repo, analysis: AnalysisResult): string {
  const usecasesText = analysis.predicted_usecases.join(' ');
  return [usecasesText, usecasesText, analysis.problem_solved, repo.name, repo.description, analysis.problem_type_tags.join(' '), analysis.domain_tags.join(' '), analysis.summary]
    .filter(Boolean)
    .join(' ');
}

async function analyzeRepo(repoId: string, env: Env): Promise<void> {
  const supabase: SupabaseClient = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY);

  const { data: repo, error: fetchError } = await supabase.from('repos').select('*').eq('id', repoId).single();

  if (fetchError || !repo) {
    console.error('Repo not found:', fetchError);
    return;
  }

  await supabase.from('repos').update({ analysis_status: 'analyzing' }).eq('id', repoId);

  try {
    const analysis = await analyzeWithClaude(repo as Repo, env.ANTHROPIC_API_KEY);
    const embeddingText = buildEmbeddingText(repo as Repo, analysis);
    const embedding = await generateEmbedding(embeddingText, env.VOYAGE_API_KEY);

    await supabase
      .from('repos')
      .update({
        ai_problem_solved: analysis.problem_solved,
        ai_predicted_usecases: analysis.predicted_usecases,
        ai_problem_type_tags: analysis.problem_type_tags,
        ai_domain_tags: analysis.domain_tags,
        ai_summary: analysis.summary,
        embedding: `[${embedding.join(',')}]`,
        analysis_status: 'ready',
      })
      .eq('id', repoId);

    console.log(`Analysis complete for ${repo.full_name}`);
  } catch (error) {
    console.error('Analysis failed:', error);
    await supabase
      .from('repos')
      .update({
        analysis_status: 'failed',
        analysis_error: String(error),
      })
      .eq('id', repoId);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'GET' && new URL(request.url).pathname === '/health') {
      return new Response(JSON.stringify({ status: 'healthy' }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    try {
      const { repo_id } = (await request.json()) as { repo_id: string };

      if (!repo_id) {
        return new Response(JSON.stringify({ error: 'repo_id required' }), { status: 400 });
      }

      await analyzeRepo(repo_id, env);

      return new Response(JSON.stringify({ success: true }), {
        headers: { 'Content-Type': 'application/json' },
      });
    } catch (error) {
      console.error('Worker error:', error);
      return new Response(JSON.stringify({ error: String(error) }), { status: 500 });
    }
  },
};
