-- Create video_generations table for rate limiting
CREATE TABLE IF NOT EXISTS video_generations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    video_id TEXT NOT NULL,
    video_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_video_generations_user_id ON video_generations(user_id);
CREATE INDEX idx_video_generations_created_at ON video_generations(created_at);
CREATE INDEX idx_video_generations_user_created ON video_generations(user_id, created_at);

-- Add video_url column to messages table for storing video URLs
ALTER TABLE messages
ADD COLUMN IF NOT EXISTS video_url TEXT;

-- Index for video_url
CREATE INDEX IF NOT EXISTS idx_messages_video_url ON messages(video_url) WHERE video_url IS NOT NULL;

