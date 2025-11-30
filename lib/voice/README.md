# Voice Cloning API

## Quick Start

### 1. Record Voice Clips
During training, users record 5 voice clips (5-10 seconds each). These are automatically uploaded to Supabase Storage.

### 2. Create Voice Clone
After training completes, create the voice clone:

```typescript
const response = await fetch("/api/voice/create-voice", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    twinId: "uuid",
    voiceClips: [], // Not needed - fetched from DB
  }),
});

const { voiceId } = await response.json();
```

### 3. Synthesize Speech
Convert text to speech:

```typescript
const response = await fetch("/api/voice/synthesize", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    twinId: "uuid",
    text: "Hello, this is my cloned voice!",
  }),
});

const { audioUrl } = await response.json();
const audio = new Audio(audioUrl);
audio.play();
```

## Integration with Chat

Add voice synthesis to chat responses:

```typescript
// In chat message handler
const llmResponse = "Your AI response text";

// Synthesize if user has Twin+
if (hasTwinPlus) {
  const { audioUrl } = await fetch("/api/voice/synthesize", {
    method: "POST",
    body: JSON.stringify({ twinId, text: llmResponse }),
  }).then(r => r.json());
  
  // Play audio
  new Audio(audioUrl).play();
}
```

## Requirements

- Twin+ subscription (checked automatically)
- ElevenLabs API key configured
- 5 voice clips uploaded (5-10 seconds each)

