-- Create moderation queue table
CREATE TABLE IF NOT EXISTS moderation_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    category TEXT NOT NULL, -- 'SELF_HARM', 'ILLEGAL', 'NSFW', 'VIOLENT', 'SAFE'
    confidence DECIMAL(3, 2) NOT NULL,
    status TEXT DEFAULT 'pending', -- 'pending', 'reviewed', 'approved', 'rejected'
    reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create moderation_logs table for tracking all moderation decisions
CREATE TABLE IF NOT EXISTS moderation_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id UUID REFERENCES messages(id) ON DELETE SET NULL,
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    category TEXT NOT NULL,
    confidence DECIMAL(3, 2) NOT NULL,
    action_taken TEXT NOT NULL, -- 'allowed', 'blocked', 'escalated', 'neutral_fallback'
    spicy_mode BOOLEAN DEFAULT FALSE,
    user_tier TEXT, -- 'basic', 'twin_plus', null
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_moderation_queue_status ON moderation_queue(status);
CREATE INDEX idx_moderation_queue_category ON moderation_queue(category);
CREATE INDEX idx_moderation_queue_created_at ON moderation_queue(created_at);
CREATE INDEX idx_moderation_queue_message_id ON moderation_queue(message_id);

CREATE INDEX idx_moderation_logs_conversation_id ON moderation_logs(conversation_id);
CREATE INDEX idx_moderation_logs_category ON moderation_logs(category);
CREATE INDEX idx_moderation_logs_created_at ON moderation_logs(created_at);

