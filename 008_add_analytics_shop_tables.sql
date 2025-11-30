-- Create twin_stats table for analytics
CREATE TABLE IF NOT EXISTS twin_stats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    twin_id UUID NOT NULL REFERENCES twins(id) ON DELETE CASCADE,
    score DECIMAL(5, 2) NOT NULL DEFAULT 0.00, -- Percentage (0-100)
    total_conversations INTEGER NOT NULL DEFAULT 0,
    unlocked_conversations INTEGER NOT NULL DEFAULT 0,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(twin_id, period_start, period_end)
);

-- Indexes for twin_stats
CREATE INDEX idx_twin_stats_twin_id ON twin_stats(twin_id);
CREATE INDEX idx_twin_stats_score ON twin_stats(score DESC);
CREATE INDEX idx_twin_stats_period ON twin_stats(period_start, period_end);
CREATE INDEX idx_twin_stats_last_updated ON twin_stats(last_updated);

-- Create premade_twins table for shop templates
CREATE TABLE IF NOT EXISTS premade_twins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    profile_json JSONB NOT NULL,
    voice_id TEXT, -- ElevenLabs voice_id (optional)
    style_tags TEXT[], -- Array of tags like ['flirty', 'intellectual', 'funny']
    price_cents INTEGER NOT NULL, -- Price in cents ($10 = 1000, $50 = 5000)
    preview_image_url TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for premade_twins
CREATE INDEX idx_premade_twins_active ON premade_twins(is_active) WHERE is_active = TRUE;
CREATE INDEX idx_premade_twins_price ON premade_twins(price_cents);

-- Create twin_purchases table to track shop purchases
CREATE TABLE IF NOT EXISTS twin_purchases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    premade_twin_id UUID NOT NULL REFERENCES premade_twins(id) ON DELETE CASCADE,
    twin_id UUID REFERENCES twins(id) ON DELETE SET NULL, -- The created test twin
    price_cents INTEGER NOT NULL,
    stripe_payment_intent_id TEXT,
    purchased_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for twin_purchases
CREATE INDEX idx_twin_purchases_user_id ON twin_purchases(user_id);
CREATE INDEX idx_twin_purchases_premade_twin_id ON twin_purchases(premade_twin_id);
CREATE INDEX idx_twin_purchases_twin_id ON twin_purchases(twin_id);

