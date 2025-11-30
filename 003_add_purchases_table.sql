-- Create purchases table for Ghost Mode and other purchases
CREATE TABLE IF NOT EXISTS purchases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL, -- 'ghost_mode', 'premium', etc.
    conversation_id UUID REFERENCES conversations(id) ON DELETE SET NULL,
    payment_intent_id TEXT,
    amount DECIMAL(10, 2) NOT NULL,
    status TEXT DEFAULT 'completed', -- 'pending', 'completed', 'failed', 'refunded'
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_purchases_user_id ON purchases(user_id);
CREATE INDEX idx_purchases_type ON purchases(type);
CREATE INDEX idx_purchases_conversation_id ON purchases(conversation_id);
CREATE INDEX idx_purchases_created_at ON purchases(created_at);

