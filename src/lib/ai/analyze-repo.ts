import Anthropic from '@anthropic-ai/sdk';
import type { AIAnalysisResult } from '@/types';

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

Analyze this repository and provide information in PRIORITY ORDER:

### 1. Problem Solved (2-3 sentences)
What specific problem does this repository solve? Be concrete and practical.

### 2. PREDICTED USE CASES (HIGHEST PRIORITY - 5-8 items)
**This is the most important field.** Answer: "When would a developer need this?"

Format: action-verb + object (e.g., "building-chat-ui", "handling-file-uploads")

Think about SPECIFIC scenarios:
- What task triggers the need for this repo?
- What is the developer trying to accomplish?
- In what situation would someone search for this?

Examples of good use cases:
- "building-chat-ui" (not just "chat")
- "authenticating-users-with-oauth" (not just "auth")
- "generating-pdf-from-html" (not just "pdf")
- "rate-limiting-api-requests" (not just "rate-limit")

### 3. Problem Type Tags (2-4 tags)
What TYPE of problem is being solved?
Examples: authentication, file-upload, state-management, caching, logging, testing

### 4. Domain Tags (3-5 tags)
What domain/area does this belong to?
Examples: ai, devtools, web-framework, database, cli, ui-component

### 5. Summary (1 paragraph)
A concise summary optimized for semantic search. Focus on USE CASES and scenarios.

---

## Output Format

Respond ONLY with valid JSON (no markdown, no explanation):

{
  "problem_solved": "...",
  "predicted_usecases": ["building-x", "handling-y", "creating-z", ...],
  "problem_type_tags": ["...", "..."],
  "domain_tags": ["...", "..."],
  "summary": "..."
}

## Critical Guidelines

- **USE CASES are the #1 priority** - generate at least 5, up to 8
- Use lowercase, hyphenated format (e.g., "building-chat-ui")
- Use cases should be ACTION-ORIENTED (verb-ing + noun)
- Be SPECIFIC rather than generic
- Think: "What would a developer type when searching for this?"
- Each use case should be a distinct scenario`;

interface RepoContext {
  owner: string;
  name: string;
  description: string | null;
  stars_count: number;
  languages: Record<string, number>;
  topics: string[];
  readme_content: string | null;
}

function buildPrompt(context: RepoContext): string {
  const languagesStr = Object.entries(context.languages)
    .map(([lang, bytes]) => `${lang} (${bytes} bytes)`)
    .join(', ') || 'Not specified';
    
  const topicsStr = context.topics.length > 0 ? context.topics.join(', ') : 'None';
  const readmeContent = context.readme_content?.slice(0, 15000) || 'No README available';
  
  return ANALYSIS_PROMPT
    .replace('{owner}', context.owner)
    .replace('{name}', context.name)
    .replace('{description}', context.description || 'No description')
    .replace('{stars_count}', String(context.stars_count))
    .replace('{languages}', languagesStr)
    .replace('{topics}', topicsStr)
    .replace('{readme_content}', readmeContent);
}

function normalizeUseCases(usecases: string[]): string[] {
  return usecases
    .map(uc => uc.toLowerCase().trim().replace(/\s+/g, '-'))
    .filter(uc => uc.length > 0 && uc.length < 60)
    .filter(uc => uc.includes('-'))
    .slice(0, 10);
}

function normalizeTags(tags: string[]): string[] {
  return tags
    .map(tag => tag.toLowerCase().trim().replace(/\s+/g, '-'))
    .filter(tag => tag.length > 0 && tag.length < 50)
    .slice(0, 8);
}

function validateAndNormalize(result: AIAnalysisResult): AIAnalysisResult {
  return {
    problem_solved: result.problem_solved?.trim() || 'Unknown',
    predicted_usecases: normalizeUseCases(result.predicted_usecases || []),
    problem_type_tags: normalizeTags(result.problem_type_tags || []),
    domain_tags: normalizeTags(result.domain_tags || []),
    summary: result.summary?.trim() || '',
  };
}

export async function analyzeRepository(context: RepoContext): Promise<AIAnalysisResult> {
  const anthropic = new Anthropic();
  const prompt = buildPrompt(context);
  
  const response = await anthropic.messages.create({
    model: 'claude-3-haiku-20240307',
    max_tokens: 1024,
    messages: [{ role: 'user', content: prompt }],
  });

  const content = response.content[0];
  if (content.type !== 'text') {
    throw new Error('Unexpected response type from Claude');
  }

  const jsonMatch = content.text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('No JSON found in Claude response');
  }

  const result = JSON.parse(jsonMatch[0]) as AIAnalysisResult;
  return validateAndNormalize(result);
}
