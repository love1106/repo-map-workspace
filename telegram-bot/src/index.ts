import { Bot, Context, session } from 'grammy';
import Anthropic from '@anthropic-ai/sdk';
import { AGENT_TOOLS } from './tools.js';
import { SYSTEM_PROMPT } from './prompts.js';

const bot = new Bot(process.env.TELEGRAM_BOT_TOKEN!);
const anthropic = new Anthropic();
const API_BASE_URL = process.env.REPOMAP_API_URL || 'http://localhost:3000';

interface SessionData {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
}

interface BotContext extends Context {
  session: SessionData;
}

bot.use(
  session({
    initial: (): SessionData => ({ messages: [] }),
  })
);

async function executeTool(name: string, input: Record<string, unknown>): Promise<string> {
  try {
    switch (name) {
      case 'add_repo': {
        const response = await fetch(`${API_BASE_URL}/api/repos`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            github_url: input.github_url,
            personal_tags: input.personal_tags,
          }),
        });

        if (!response.ok) {
          const error = await response.json();
          return JSON.stringify({ error: error.message || 'Failed to add repo' });
        }

        return JSON.stringify(await response.json());
      }

      case 'search_repos': {
        const params = new URLSearchParams({
          q: String(input.query),
          limit: String(input.limit || 5),
        });
        if (Array.isArray(input.tags) && input.tags.length) {
          params.set('tags', input.tags.join(','));
        }

        const response = await fetch(`${API_BASE_URL}/api/search?${params}`);
        return JSON.stringify(await response.json());
      }

      case 'get_recent_repos': {
        const response = await fetch(`${API_BASE_URL}/api/repos?limit=${input.limit || 5}&sort=recent`);
        return JSON.stringify(await response.json());
      }

      case 'get_repo_detail': {
        const response = await fetch(`${API_BASE_URL}/api/repos/by-name/${encodeURIComponent(String(input.repo_name))}`);
        if (!response.ok) {
          return JSON.stringify({ error: 'Repo not found' });
        }
        return JSON.stringify(await response.json());
      }

      case 'update_repo_tags': {
        const getResponse = await fetch(`${API_BASE_URL}/api/repos/by-name/${encodeURIComponent(String(input.repo_name))}`);
        if (!getResponse.ok) {
          return JSON.stringify({ error: 'Repo not found' });
        }
        const repo = (await getResponse.json()) as { id: string };

        const updateResponse = await fetch(`${API_BASE_URL}/api/repos/${repo.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            personal_tags: input.personal_tags,
            notes: input.notes,
          }),
        });
        return JSON.stringify(await updateResponse.json());
      }

      case 'list_tags': {
        const response = await fetch(`${API_BASE_URL}/api/tags?type=${input.type || 'all'}&limit=${input.limit || 20}`);
        return JSON.stringify(await response.json());
      }

      default:
        return JSON.stringify({ error: `Unknown tool: ${name}` });
    }
  } catch (error) {
    return JSON.stringify({ error: String(error) });
  }
}

async function processWithClaude(
  userMessage: string,
  conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }>
): Promise<string> {
  const messages: Anthropic.MessageParam[] = [
    ...conversationHistory.slice(-20).map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    })),
    { role: 'user' as const, content: userMessage },
  ];

  let response = await anthropic.messages.create({
    model: 'claude-3-haiku-20240307',
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    tools: AGENT_TOOLS,
    messages,
  });

  while (response.stop_reason === 'tool_use') {
    const toolUseBlocks = response.content.filter((block): block is Anthropic.ToolUseBlock => block.type === 'tool_use');

    const toolResults: Anthropic.ToolResultBlockParam[] = await Promise.all(
      toolUseBlocks.map(async (toolUse) => ({
        type: 'tool_result' as const,
        tool_use_id: toolUse.id,
        content: await executeTool(toolUse.name, toolUse.input as Record<string, unknown>),
      }))
    );

    response = await anthropic.messages.create({
      model: 'claude-3-haiku-20240307',
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      tools: AGENT_TOOLS,
      messages: [
        ...messages,
        { role: 'assistant' as const, content: response.content },
        { role: 'user' as const, content: toolResults },
      ],
    });
  }

  const textBlock = response.content.find((block): block is Anthropic.TextBlock => block.type === 'text');

  return textBlock?.text || 'Sorry, I could not process that request.';
}

bot.on('message:text', async (ctx: BotContext) => {
  const userMessage = ctx.message.text;
  const session = ctx.session;

  await ctx.replyWithChatAction('typing');

  try {
    const response = await processWithClaude(userMessage, session.messages);

    session.messages.push({ role: 'user', content: userMessage }, { role: 'assistant', content: response });

    if (session.messages.length > 40) {
      session.messages = session.messages.slice(-40);
    }

    if (response.length > 4000) {
      const chunks = response.match(/.{1,4000}/gs) || [];
      for (const chunk of chunks) {
        await ctx.reply(chunk, { parse_mode: 'Markdown' });
      }
    } else {
      await ctx.reply(response, { parse_mode: 'Markdown' });
    }
  } catch (error) {
    console.error('Error processing message:', error);
    await ctx.reply('Sorry, something went wrong. Please try again.');
  }
});

bot.command('start', async (ctx: BotContext) => {
  ctx.session.messages = [];

  await ctx.reply(
    `*RepoMap AI Assistant*\n\n` +
      `I help you save and find GitHub repos!\n\n` +
      `*How to use:*\n` +
      `- Paste GitHub URL to save repo\n` +
      `- Describe what you need to find repos\n` +
      `- Chat naturally, I understand!\n\n` +
      `*Examples:*\n` +
      `"find auth library for nextjs"\n` +
      `"https://github.com/vercel/ai"\n` +
      `"any repo for pdf generation?"`,
    { parse_mode: 'Markdown' }
  );
});

bot.command('clear', async (ctx: BotContext) => {
  ctx.session.messages = [];
  await ctx.reply('Conversation history cleared!');
});

bot.command('help', async (ctx: BotContext) => {
  await ctx.reply(
    `*RepoMap Help*\n\n` +
      `*Save repo:*\n` +
      `- Paste GitHub link\n` +
      `- "save https://github.com/... with tag xyz"\n\n` +
      `*Find repo:*\n` +
      `- "find repo for authentication"\n` +
      `- "need tool for pdf generation"\n` +
      `- "any react state management?"\n\n` +
      `*Other:*\n` +
      `- "show recent repos"\n` +
      `- "details about owner/repo"\n` +
      `- "list tags"\n\n` +
      `/clear - Clear chat history\n` +
      `/start - Start over`,
    { parse_mode: 'Markdown' }
  );
});

bot.catch((err) => {
  console.error('Bot error:', err);
});

bot.start();
console.log('RepoMap AI Agent started!');
