const VOYAGE_API_URL = 'https://api.voyageai.com/v1/embeddings';

interface VoyageEmbeddingResponse {
  data: Array<{
    embedding: number[];
  }>;
}

export async function generateEmbedding(text: string): Promise<number[]> {
  const apiKey = process.env.VOYAGE_API_KEY;
  
  if (!apiKey) {
    throw new Error('Missing VOYAGE_API_KEY environment variable');
  }

  const response = await fetch(VOYAGE_API_URL, {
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
    const error = await response.text();
    throw new Error(`Voyage API error: ${response.status} - ${error}`);
  }

  const data = (await response.json()) as VoyageEmbeddingResponse;
  return data.data[0].embedding;
}

export async function generateQueryEmbedding(query: string): Promise<number[]> {
  const apiKey = process.env.VOYAGE_API_KEY;
  
  if (!apiKey) {
    throw new Error('Missing VOYAGE_API_KEY environment variable');
  }

  const response = await fetch(VOYAGE_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'voyage-2',
      input: query,
      input_type: 'query',
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Voyage API error: ${response.status} - ${error}`);
  }

  const data = (await response.json()) as VoyageEmbeddingResponse;
  return data.data[0].embedding;
}

interface RepoForEmbedding {
  name: string;
  description: string | null;
  ai_problem_solved: string | null;
  ai_predicted_usecases: string[];
  ai_problem_type_tags: string[];
  ai_domain_tags: string[];
  ai_summary: string | null;
}

export function buildEmbeddingText(repo: RepoForEmbedding): string {
  const usecasesText = repo.ai_predicted_usecases.join(' ');
  
  return [
    usecasesText,
    usecasesText,
    repo.ai_problem_solved,
    repo.name,
    repo.description,
    repo.ai_problem_type_tags.join(' '),
    repo.ai_domain_tags.join(' '),
    repo.ai_summary,
  ]
    .filter(Boolean)
    .join(' ');
}
