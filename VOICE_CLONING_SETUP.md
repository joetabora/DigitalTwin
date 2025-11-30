# Voice Cloning Setup

## Overview

Voice cloning uses ElevenLabs API to create voice profiles from recorded snippets and synthesize speech in the user's voice.

## Features

- **5-10 second recordings**: Enforced duration validation
- **Review and re-record**: Users can review clips before finalizing
- **ElevenLabs integration**: Server-side API calls (keys never exposed)
- **Voice synthesis**: Convert text to speech in cloned voice
- **Twin+ feature**: Requires Twin+ subscription

## Setup

### 1. ElevenLabs Configuration

1. Create account at https://elevenlabs.io
2. Get API key from Dashboard → Profile → API Key
3. Add to `.env.local`:

```env
ELEVENLABS_API_KEY=your_elevenlabs_api_key_here
```

### 2. Database

Voice ID is stored in `twins.profile_json.elevenlabs_voice_id` (JSONB field).

Optional migration (already handled in code):
```sql
-- Run 005_add_voice_id.sql if you want to add an index
```

### 3. Supabase Storage

Ensure `twins` bucket exists and allows uploads:
- Go to Supabase Dashboard → Storage
- Create bucket `twins` if it doesn't exist
- Set appropriate RLS policies

## API Endpoints

### POST `/api/voice/upload`
Uploads a voice clip to Supabase Storage.

**Request:**
- FormData with `audio` file and `index` number

**Response:**
```json
{
  "storagePath": "twins/voice/xxx.webm",
  "url": "https://...",
  "success": true
}
```

### POST `/api/voice/create-voice`
Creates a voice clone from uploaded clips (requires Twin+).

**Request:**
```json
{
  "twinId": "uuid",
  "voiceClips": []
}
```

**Response:**
```json
{
  "voiceId": "elevenlabs_voice_id",
  "success": true
}
```

### POST `/api/voice/synthesize`
Synthesizes speech from text (requires Twin+).

**Request:**
```json
{
  "twinId": "uuid",
  "text": "Hello, this is my cloned voice!"
}
```

**Response:**
```json
{
  "audioUrl": "https://signed-url-to-audio.mp3",
  "success": true
}
```

## Frontend Components

### VoiceStep Component
- Records 5 voice clips (5-10 seconds each)
- Shows duration timer during recording
- Validates duration before upload
- Allows review and re-recording
- Uploads to Supabase Storage automatically

## Usage Examples

See `lib/voice/usageExample.ts` for complete examples:

1. **Create voice clone** after training
2. **Synthesize speech** from LLM responses
3. **Complete chat flow** with voice synthesis
4. **Upload clips** during training

## Integration with Chat

To use voice synthesis in chat:

```typescript
// After getting LLM response
const { audioUrl } = await fetch("/api/voice/synthesize", {
  method: "POST",
  body: JSON.stringify({
    twinId: otherTwinId,
    text: llmResponse,
  }),
}).then(r => r.json());

// Play audio
const audio = new Audio(audioUrl);
audio.play();
```

## Acceptance Tests

1. **Recording + saving**:
   - Record a 7-second clip
   - Verify file appears in Supabase Storage
   - Check `twin_voice_clips` table has entry

2. **Create voice**:
   - Call `/api/voice/create-voice` with 5 clips
   - Verify `voice_id` returned
   - Check stored in `twins.profile_json.elevenlabs_voice_id`

3. **Synthesize**:
   - Call `/api/voice/synthesize` with text
   - Verify signed URL returned
   - Play audio in browser - should sound like user's voice

## Security

- ✅ ElevenLabs API key stored server-side only
- ✅ Feature gated by Twin+ subscription
- ✅ User authentication required for all endpoints
- ✅ Audio files stored in private Supabase Storage
- ✅ Signed URLs expire after 1 hour

## Troubleshooting

### "ELEVENLABS_API_KEY not configured"
- Add key to `.env.local`
- Restart dev server

### "Voice cloning requires Twin+ subscription"
- User needs to upgrade to Twin+ plan
- Check subscription status in `users` table

### "Recording too short/long"
- Ensure clips are 5-10 seconds
- Component validates before upload

### Upload fails
- Check Supabase Storage bucket exists
- Verify RLS policies allow uploads
- Check network connection

