# Video Avatar Setup (HeyGen)

## Overview

Video avatar generation uses HeyGen API to create lip-synced video avatars from text and voice. This is a Twin+ feature with rate limiting for free tier users.

## Features

- **Lip-synced video avatars** from text + ElevenLabs voice
- **Rate limiting**: Free tier (5/day), Twin+ (unlimited)
- **"Play as Video" button** in chat interface
- **Automatic video embedding** when available
- **Max 20 seconds** per video (300 characters)

## Setup

### 1. HeyGen Configuration

1. Create account at https://heygen.com
2. Get API key from Dashboard → API Keys
3. Create or select an avatar in HeyGen Dashboard
4. Get avatar ID from avatar settings
5. Add to `.env.local`:

```env
HEYGEN_API_KEY=your_heygen_api_key_here
HEYGEN_DEFAULT_AVATAR_ID=your_avatar_id_here
```

### 2. Database Migration

Run the migration to add video support:

```sql
-- Run 006_add_video_tables.sql in Supabase SQL Editor
```

This creates:
- `video_generations` table for rate limiting
- `video_url` column in `messages` table

## API Endpoints

### POST `/api/video/generate`
Generates a video avatar from text and voice.

**Request:**
```json
{
  "text": "Hello, this is my video avatar!",
  "voiceId": "elevenlabs_voice_id",
  "twinId": "uuid",
  "messageId": "uuid",
  "avatarId": "heygen_avatar_id" // optional
}
```

**Response:**
```json
{
  "videoId": "heygen_video_id",
  "videoUrl": "https://...",
  "status": "completed",
  "success": true
}
```

**Or if processing:**
```json
{
  "videoId": "heygen_video_id",
  "status": "processing",
  "message": "Video is being generated..."
}
```

### GET `/api/video/status?videoId=xxx`
Check video generation status.

**Response:**
```json
{
  "videoId": "xxx",
  "status": "completed" | "processing" | "failed",
  "videoUrl": "https://..." // if completed
}
```

## Rate Limiting

- **Free tier**: 5 videos per 24 hours
- **Twin+ tier**: Unlimited videos
- Rate limit tracked in `video_generations` table
- Resets daily at midnight UTC

## Frontend Integration

### VideoButton Component
- Appears on twin messages (if user has Twin+)
- Generates video on demand
- Polls for completion if needed
- Updates message with video URL

### MessageThread Component
- Shows video player when `video_url` exists
- Displays text alongside video
- "Play as Video" button for text-only messages

## Usage Example

```typescript
// Generate video from chat message
const response = await fetch("/api/video/generate", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    text: "Hello! This is my video avatar speaking.",
    voiceId: "elevenlabs_voice_id",
    twinId: "twin_uuid",
    messageId: "message_uuid",
  }),
});

const { videoUrl } = await response.json();
// Video URL is automatically stored in message.video_url
```

## HeyGen API Integration

The integration uses HeyGen's video generation API:

1. **Create video task** - Returns `video_id`
2. **Poll for completion** - Check status every 2 seconds
3. **Get video URL** - Download or stream when ready

## Acceptance Tests

1. **Twin+ user generates video**:
   - Send text to `/api/video/generate`
   - Verify `videoUrl` returned
   - Video should be playable in browser

2. **Frontend plays video**:
   - Click "Play as Video" button
   - Video should appear inline
   - Text should remain visible

3. **Rate limiting**:
   - Free tier user generates 5 videos
   - 6th attempt should return 429 error
   - Twin+ user should have unlimited access

## Troubleshooting

### "HEYGEN_API_KEY not configured"
- Add key to `.env.local`
- Restart dev server

### "Video avatars require Twin+ subscription"
- User needs Twin+ plan
- Check `users.subscription_tier` in database

### "Rate limit exceeded"
- Free tier: Wait 24 hours or upgrade to Twin+
- Check `video_generations` table for count

### Video generation timeout
- HeyGen may take 30-60 seconds
- Check video status via `/api/video/status`
- Retry if needed

## Alternative: Rizzle API

If using Rizzle instead of HeyGen, update `lib/video/heygen.ts`:

```typescript
// Rizzle API endpoint
const RIZZLE_API_URL = "https://api.rizzle.ai/v1";

// Similar structure but different API format
```

## Security

- ✅ HeyGen API key stored server-side only
- ✅ Feature gated by Twin+ subscription
- ✅ User authentication required
- ✅ Rate limiting enforced
- ✅ Video URLs stored securely

