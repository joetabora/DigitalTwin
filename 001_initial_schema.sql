-- Enable pgvector extension for vector embeddings
CREATE EXTENSION IF NOT EXISTS vector;

-- Create enums
CREATE TYPE twin_status AS ENUM ('draft', 'active', 'disabled');
CREATE TYPE conversation_state AS ENUM ('open', 'unlocked', 'rejected');
CREATE TYPE sender_type AS ENUM ('twin', 'human', 'system');

-- Users table (linked to Clerk authentication)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clerk_id TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Twins table (digital twin profiles)
CREATE TABLE twins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    profile_json JSONB NOT NULL DEFAULT '{}',
    status twin_status NOT NULL DEFAULT 'draft',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Twin photos table
CREATE TABLE twin_photos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    twin_id UUID NOT NULL REFERENCES twins(id) ON DELETE CASCADE,
    storage_path TEXT NOT NULL,
    meta JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Twin voice clips table
CREATE TABLE twin_voice_clips (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    twin_id UUID NOT NULL REFERENCES twins(id) ON DELETE CASCADE,
    url TEXT NOT NULL,
    transcript TEXT,
    meta JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Twin questions and answers table
CREATE TABLE twin_questions_answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    twin_id UUID NOT NULL REFERENCES twins(id) ON DELETE CASCADE,
    q_key TEXT NOT NULL,
    answer TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(twin_id, q_key)
);

-- Conversations table (matches between twins)
CREATE TABLE conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    twin_a_id UUID NOT NULL REFERENCES twins(id) ON DELETE CASCADE,
    twin_b_id UUID NOT NULL REFERENCES twins(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    state conversation_state NOT NULL DEFAULT 'open',
    CHECK (twin_a_id != twin_b_id)
);

-- Messages table (conversation messages with vector embeddings)
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_type sender_type NOT NULL,
    sender_id TEXT NOT NULL,
    content TEXT NOT NULL,
    embedding vector(1536), -- OpenAI ada-002 dimension, adjust as needed
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Memory summaries table
CREATE TABLE memory_summaries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    twin_id UUID NOT NULL REFERENCES twins(id) ON DELETE CASCADE,
    summary TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for high concurrency and performance

-- Users indexes
CREATE INDEX idx_users_clerk_id ON users(clerk_id);
CREATE INDEX idx_users_email ON users(email);

-- Twins indexes
CREATE INDEX idx_twins_user_id ON twins(user_id);
CREATE INDEX idx_twins_status ON twins(status);
CREATE INDEX idx_twins_created_at ON twins(created_at);
CREATE INDEX idx_twins_user_status ON twins(user_id, status);

-- Twin photos indexes
CREATE INDEX idx_twin_photos_twin_id ON twin_photos(twin_id);
CREATE INDEX idx_twin_photos_created_at ON twin_photos(created_at);

-- Twin voice clips indexes
CREATE INDEX idx_twin_voice_clips_twin_id ON twin_voice_clips(twin_id);
CREATE INDEX idx_twin_voice_clips_created_at ON twin_voice_clips(created_at);

-- Twin questions answers indexes
CREATE INDEX idx_twin_questions_answers_twin_id ON twin_questions_answers(twin_id);
CREATE INDEX idx_twin_questions_answers_q_key ON twin_questions_answers(q_key);
CREATE INDEX idx_twin_questions_answers_twin_q_key ON twin_questions_answers(twin_id, q_key);

-- Conversations indexes
CREATE INDEX idx_conversations_twin_a_id ON conversations(twin_a_id);
CREATE INDEX idx_conversations_twin_b_id ON conversations(twin_b_id);
CREATE INDEX idx_conversations_state ON conversations(state);
CREATE INDEX idx_conversations_created_at ON conversations(created_at);
CREATE INDEX idx_conversations_twin_a_state ON conversations(twin_a_id, state);
CREATE INDEX idx_conversations_twin_b_state ON conversations(twin_b_id, state);
-- Composite index for finding conversations between two twins
CREATE INDEX idx_conversations_twins ON conversations(twin_a_id, twin_b_id);

-- Messages indexes
CREATE INDEX idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX idx_messages_sender_type ON messages(sender_type);
CREATE INDEX idx_messages_sender_id ON messages(sender_id);
CREATE INDEX idx_messages_created_at ON messages(created_at);
CREATE INDEX idx_messages_conversation_created ON messages(conversation_id, created_at);
-- HNSW index for vector similarity search on embeddings (cosine distance)
CREATE INDEX idx_messages_embedding ON messages USING hnsw (embedding vector_cosine_ops);

-- Memory summaries indexes
CREATE INDEX idx_memory_summaries_twin_id ON memory_summaries(twin_id);
CREATE INDEX idx_memory_summaries_created_at ON memory_summaries(created_at);
CREATE INDEX idx_memory_summaries_twin_created ON memory_summaries(twin_id, created_at DESC);

-- Function to update updated_at timestamp on twins
CREATE OR REPLACE FUNCTION update_twins_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update updated_at on twins
CREATE TRIGGER trigger_update_twins_updated_at
    BEFORE UPDATE ON twins
    FOR EACH ROW
    EXECUTE FUNCTION update_twins_updated_at();

