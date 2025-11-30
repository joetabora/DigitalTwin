-- Add subscription fields to users table
ALTER TABLE users
ADD COLUMN IF NOT EXISTS is_paying BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS subscription_tier TEXT, -- 'basic', 'twin_plus', null
ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT,
ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_users_is_paying ON users(is_paying);
CREATE INDEX IF NOT EXISTS idx_users_subscription_tier ON users(subscription_tier);
CREATE INDEX IF NOT EXISTS idx_users_stripe_customer_id ON users(stripe_customer_id);

