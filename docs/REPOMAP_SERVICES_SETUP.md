# REPOMAP - Services Setup Checklist

> **Purpose**: Danh sách các dịch vụ cần đăng ký và setup cho staging environment

---

## Services Overview

| # | Service | Purpose | Free Tier | Required |
|---|---------|---------|-----------|----------|
| 1 | Supabase | Database + pgvector | 500MB, 1GB storage | ✅ Yes |
| 2 | Vercel | Frontend hosting | 100GB bandwidth | ✅ Yes |
| 3 | Cloudflare | Worker (background jobs) | 100k req/day | ✅ Yes |
| 4 | Anthropic | Claude API (AI analysis) | Pay-per-use | ✅ Yes |
| 5 | Voyage AI | Embeddings | 50M tokens free | ✅ Yes |
| 6 | GitHub | OAuth + API | Unlimited | ✅ Yes |
| 7 | Telegram | Bot API | Free | ⚡ Optional |

---

## 1. Supabase

**URL**: https://supabase.com

**Purpose**: PostgreSQL database + pgvector for semantic search

### Setup Steps:
- [ ] Đăng ký account tại https://supabase.com
- [ ] Create new project: `repomap-staging`
- [ ] Chọn region gần nhất (Singapore recommended)
- [ ] Lưu lại credentials

### Credentials cần lấy:
```
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_KEY=eyJ...
DATABASE_URL=postgresql://postgres:[password]@db.xxx.supabase.co:5432/postgres
```

### Post-setup:
- [ ] Enable pgvector extension (SQL Editor → `CREATE EXTENSION vector;`)
- [ ] Run database migrations

---

## 2. Vercel

**URL**: https://vercel.com

**Purpose**: Next.js frontend + API routes hosting

### Setup Steps:
- [ ] Đăng ký/Login với GitHub account
- [ ] Import repository (sau khi có code)
- [ ] Configure environment variables

### Credentials cần lấy:
```
(Không cần credential, deploy qua GitHub integration)
```

### Settings:
- [ ] Framework: Next.js
- [ ] Build command: `npm run build`
- [ ] Output directory: `.next`

---

## 3. Cloudflare

**URL**: https://dash.cloudflare.com

**Purpose**: Workers Unbound cho background AI analysis

### Setup Steps:
- [ ] Đăng ký account tại https://dash.cloudflare.com
- [ ] Vào Workers & Pages
- [ ] Create worker: `repomap-analysis`
- [ ] Enable Workers Unbound (Settings → Usage Model → Unbound)

### Credentials cần lấy:
```
CLOUDFLARE_ACCOUNT_ID=xxx
CLOUDFLARE_API_TOKEN=xxx (Create token với Workers permissions)
CLOUDFLARE_WORKER_URL=https://repomap-analysis.xxx.workers.dev
```

### Wrangler Setup (local):
```bash
npm install -g wrangler
wrangler login
```

---

## 4. Anthropic (Claude API)

**URL**: https://console.anthropic.com

**Purpose**: AI analysis cho repos (dùng Claude Haiku)

### Setup Steps:
- [ ] Đăng ký tại https://console.anthropic.com
- [ ] Add payment method (required)
- [ ] Create API key

### Credentials cần lấy:
```
ANTHROPIC_API_KEY=sk-ant-api03-xxx
```

### Pricing (Haiku):
- Input: $0.25 / 1M tokens
- Output: $1.25 / 1M tokens
- Estimated: ~$0.01 per repo analysis

---

## 5. Voyage AI

**URL**: https://www.voyageai.com

**Purpose**: Text embeddings cho semantic search

### Setup Steps:
- [ ] Đăng ký tại https://dash.voyageai.com
- [ ] Verify email
- [ ] Create API key

### Credentials cần lấy:
```
VOYAGE_API_KEY=voyage-xxx
```

### Free Tier:
- 50 million tokens/month
- Model: `voyage-2` (1536 dimensions)

---

## 6. GitHub

**URL**: https://github.com/settings/tokens

**Purpose**: API access (higher rate limits), future OAuth

### Setup Steps:
- [ ] Vào https://github.com/settings/tokens
- [ ] Generate new token (classic)
- [ ] Scopes cần: `public_repo`, `read:user`

### Credentials cần lấy:
```
GITHUB_TOKEN=ghp_xxx
```

### Rate Limits:
- Without token: 60 requests/hour
- With token: 5,000 requests/hour

---

## 7. Telegram Bot (Optional)

**URL**: https://t.me/BotFather

**Purpose**: Telegram AI Agent cho quick add/search

### Setup Steps:
- [ ] Chat với @BotFather trên Telegram
- [ ] Send `/newbot`
- [ ] Đặt tên bot: `RepoMap Bot` (hoặc tên khác)
- [ ] Đặt username: `repomap_bot` (hoặc username khác)
- [ ] Lưu token

### Credentials cần lấy:
```
TELEGRAM_BOT_TOKEN=123456789:ABCdefGHIjklMNOpqrsTUVwxyz
```

---

## Environment File Template

Sau khi đăng ký xong, tạo file `.env.local`:

```bash
# ===========================================
# REPOMAP - Staging Environment
# ===========================================

# ----- Supabase -----
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_KEY=
DATABASE_URL=

# ----- AI Services -----
ANTHROPIC_API_KEY=
VOYAGE_API_KEY=

# ----- GitHub -----
GITHUB_TOKEN=

# ----- Cloudflare Worker -----
CLOUDFLARE_WORKER_URL=

# ----- App Config -----
NEXT_PUBLIC_APP_URL=http://localhost:3000
MOCK_USER_ID=00000000-0000-0000-0000-000000000001

# ----- Telegram (Optional) -----
TELEGRAM_BOT_TOKEN=
```

---

## Setup Order (Recommended)

```
1. GitHub Token      → Cần cho development (fetch repos)
2. Supabase          → Database setup
3. Anthropic         → AI analysis
4. Voyage AI         → Embeddings
5. Vercel            → Deploy frontend (sau khi có code)
6. Cloudflare        → Background worker
7. Telegram          → Optional, last
```

---

## Verification Checklist

Sau khi setup xong, verify từng service:

### Supabase
```bash
# Test connection
npx supabase db ping
```

### Anthropic
```bash
# Test API
curl https://api.anthropic.com/v1/messages \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2023-06-01" \
  -H "content-type: application/json" \
  -d '{"model":"claude-3-haiku-20240307","max_tokens":10,"messages":[{"role":"user","content":"Hi"}]}'
```

### Voyage AI
```bash
# Test API
curl https://api.voyageai.com/v1/embeddings \
  -H "Authorization: Bearer $VOYAGE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"voyage-2","input":"test"}'
```

### GitHub
```bash
# Test token
curl -H "Authorization: token $GITHUB_TOKEN" \
  https://api.github.com/rate_limit
```

### Cloudflare Worker
```bash
# After deploy
curl https://repomap-analysis.xxx.workers.dev/health
```

---

## Cost Estimation (Monthly)

| Service | Free Tier | Over Free Tier |
|---------|-----------|----------------|
| Supabase | $0 | $25/mo (Pro) |
| Vercel | $0 | $20/mo (Pro) |
| Cloudflare | $0 | $5/mo (Paid Workers) |
| Anthropic | ~$5-10 | Pay-per-use |
| Voyage AI | $0 | $0.1/1M tokens |
| GitHub | $0 | $0 |
| Telegram | $0 | $0 |
| **Total** | **~$5-10** | - |

---

## Notes

1. **Supabase Region**: Chọn region gần users nhất (Singapore cho VN)
2. **Anthropic**: Cần credit card để activate, nhưng chỉ charge khi dùng
3. **Cloudflare**: Phải enable "Unbound" usage model cho Workers (30s+ runtime)
4. **GitHub Token**: Classic token dễ dùng hơn Fine-grained cho MVP

---

**Document Version**: 1.0  
**Last Updated**: January 2026
