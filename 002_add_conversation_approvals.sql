-- Add approval columns to conversations table
ALTER TABLE conversations
ADD COLUMN IF NOT EXISTS twin_a_approved BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS twin_b_approved BOOLEAN DEFAULT FALSE;

-- Add index for faster approval queries
CREATE INDEX IF NOT EXISTS idx_conversations_approvals 
ON conversations(twin_a_approved, twin_b_approved) 
WHERE twin_a_approved = TRUE AND twin_b_approved = TRUE;

