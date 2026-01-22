-- RepoMap Initial Schema
-- Based on Section 7 of Master Plan

-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Repos table: shared repo metadata + AI analysis
CREATE TABLE IF NOT EXISTS repos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- GitHub metadata
    github_url TEXT UNIQUE NOT NULL,
    github_id BIGINT,
    owner TEXT NOT NULL,
    name TEXT NOT NULL,
    full_name TEXT NOT NULL,
    description TEXT,
    readme_content TEXT,
    languages JSONB DEFAULT '{}',
    stars_count INTEGER DEFAULT 0,
    forks_count INTEGER DEFAULT 0,
    github_topics TEXT[] DEFAULT '{}',
    default_branch TEXT DEFAULT 'main',
    homepage_url TEXT,
    license TEXT,
    
    -- AI-generated analysis (shared across all users)
    ai_problem_solved TEXT,
    ai_predicted_usecases TEXT[] DEFAULT '{}',
    ai_problem_type_tags TEXT[] DEFAULT '{}',
    ai_domain_tags TEXT[] DEFAULT '{}',
    ai_summary TEXT,
    ai_analysis_raw JSONB,
    
    -- Vector embedding for semantic search
    embedding vector(1536),
    
    -- Analysis status (for background job)
    analysis_status TEXT DEFAULT 'pending' 
        CHECK (analysis_status IN ('pending', 'analyzing', 'ready', 'failed')),
    analysis_error TEXT,
    
    -- Metadata
    first_indexed_by UUID,
    first_indexed_at TIMESTAMPTZ DEFAULT NOW(),
    last_synced_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User's personal tags for repos
CREATE TABLE IF NOT EXISTS user_repo_tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    repo_id UUID NOT NULL REFERENCES repos(id) ON DELETE CASCADE,
    
    -- Personal tags = Collections
    personal_tags TEXT[] DEFAULT '{}',
    personal_usecases TEXT[] DEFAULT '{}',
    notes TEXT,
    is_favorite BOOLEAN DEFAULT FALSE,
    is_private BOOLEAN DEFAULT FALSE,
    
    added_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(user_id, repo_id)
);

-- Indexes for repos
CREATE INDEX IF NOT EXISTS idx_repos_github_url ON repos(github_url);
CREATE INDEX IF NOT EXISTS idx_repos_full_name ON repos(full_name);
CREATE INDEX IF NOT EXISTS idx_repos_stars ON repos(stars_count DESC);
CREATE INDEX IF NOT EXISTS idx_repos_usecases ON repos USING GIN(ai_predicted_usecases);
CREATE INDEX IF NOT EXISTS idx_repos_problem_tags ON repos USING GIN(ai_problem_type_tags);
CREATE INDEX IF NOT EXISTS idx_repos_domain_tags ON repos USING GIN(ai_domain_tags);
CREATE INDEX IF NOT EXISTS idx_repos_status ON repos(analysis_status);

-- Indexes for user_repo_tags
CREATE INDEX IF NOT EXISTS idx_user_repo_tags_user ON user_repo_tags(user_id);
CREATE INDEX IF NOT EXISTS idx_user_repo_tags_repo ON user_repo_tags(repo_id);
CREATE INDEX IF NOT EXISTS idx_user_repo_tags_added ON user_repo_tags(user_id, added_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_repo_tags_personal ON user_repo_tags USING GIN(personal_tags);
CREATE INDEX IF NOT EXISTS idx_user_repo_tags_favorites ON user_repo_tags(user_id) WHERE is_favorite = TRUE;

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS repos_updated_at ON repos;
CREATE TRIGGER repos_updated_at BEFORE UPDATE ON repos
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS user_repo_tags_updated_at ON user_repo_tags;
CREATE TRIGGER user_repo_tags_updated_at BEFORE UPDATE ON user_repo_tags
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Get user's personal tags (= list collections)
CREATE OR REPLACE FUNCTION get_user_tags(for_user_id UUID)
RETURNS TABLE (tag_name TEXT, repo_count BIGINT)
LANGUAGE sql AS $$
    SELECT unnest(personal_tags) AS tag_name, COUNT(*) AS repo_count
    FROM user_repo_tags
    WHERE user_id = for_user_id
    GROUP BY tag_name
    ORDER BY repo_count DESC;
$$;

-- Semantic search within user's collection
CREATE OR REPLACE FUNCTION search_user_repos(
    query_embedding vector(1536),
    for_user_id UUID,
    match_threshold FLOAT DEFAULT 0.5,
    match_count INT DEFAULT 10
)
RETURNS TABLE (
    id UUID,
    full_name TEXT,
    description TEXT,
    stars_count INT,
    ai_predicted_usecases TEXT[],
    personal_tags TEXT[],
    similarity FLOAT
)
LANGUAGE plpgsql AS $$
BEGIN
    RETURN QUERY
    SELECT
        r.id, r.full_name, r.description, r.stars_count,
        r.ai_predicted_usecases, urt.personal_tags,
        1 - (r.embedding <=> query_embedding) AS similarity
    FROM repos r
    JOIN user_repo_tags urt ON urt.repo_id = r.id AND urt.user_id = for_user_id
    WHERE r.embedding IS NOT NULL 
      AND 1 - (r.embedding <=> query_embedding) > match_threshold
    ORDER BY r.embedding <=> query_embedding
    LIMIT match_count;
END;
$$;
