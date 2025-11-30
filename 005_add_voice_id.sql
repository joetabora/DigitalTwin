-- Voice ID is stored in profile_json.elevenlabs_voice_id
-- No schema changes needed, but we can add an index if needed
-- The voice_id will be stored in the JSONB profile_json field

-- Optional: Add index for faster queries if needed
-- CREATE INDEX IF NOT EXISTS idx_twins_voice_id 
-- ON twins USING GIN ((profile_json->>'elevenlabs_voice_id'));

