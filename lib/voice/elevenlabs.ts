/**
 * ElevenLabs API integration helpers
 * All API keys are stored server-side only
 */

const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;
const ELEVENLABS_API_URL = "https://api.elevenlabs.io/v1";

export interface ElevenLabsVoice {
  voice_id: string;
  name: string;
}

/**
 * Create a voice clone from audio files
 */
export async function createVoiceClone(
  audioFiles: Array<{ url: string; name: string }>,
  voiceName: string
): Promise<string> {
  if (!ELEVENLABS_API_KEY) {
    throw new Error("ELEVENLABS_API_KEY not configured");
  }

  // Download audio files
  const audioBuffers: Array<{ buffer: Buffer; name: string }> = [];

  for (const file of audioFiles) {
    const response = await fetch(file.url);
    if (!response.ok) {
      throw new Error(`Failed to download audio file: ${file.url}`);
    }
    const arrayBuffer = await response.arrayBuffer();
    audioBuffers.push({
      buffer: Buffer.from(arrayBuffer),
      name: file.name,
    });
  }

  // Create FormData (Node.js 18+ supports FormData natively)
  const formData = new FormData();
  formData.append("name", voiceName);
  
  // Add audio files as Blobs
  for (const audioData of audioBuffers) {
    const blob = new Blob([audioData.buffer], { type: "audio/webm" });
    formData.append("files", blob, audioData.name);
  }

  const response = await fetch(`${ELEVENLABS_API_URL}/voices/add`, {
    method: "POST",
    headers: {
      "xi-api-key": ELEVENLABS_API_KEY,
      // Don't set Content-Type - let fetch set it with boundary
    },
    body: formData,
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`ElevenLabs API error: ${error}`);
  }

  const data = await response.json();
  return data.voice_id;
}

/**
 * Synthesize speech from text using a voice clone
 */
export async function synthesizeSpeech(
  voiceId: string,
  text: string
): Promise<ArrayBuffer> {
  if (!ELEVENLABS_API_KEY) {
    throw new Error("ELEVENLABS_API_KEY not configured");
  }

  const response = await fetch(
    `${ELEVENLABS_API_URL}/text-to-speech/${voiceId}`,
    {
      method: "POST",
      headers: {
        "xi-api-key": ELEVENLABS_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_multilingual_v2",
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
        },
      }),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`ElevenLabs synthesis error: ${error}`);
  }

  return await response.arrayBuffer();
}

/**
 * Get voice details
 */
export async function getVoice(voiceId: string): Promise<ElevenLabsVoice> {
  if (!ELEVENLABS_API_KEY) {
    throw new Error("ELEVENLABS_API_KEY not configured");
  }

  const response = await fetch(`${ELEVENLABS_API_URL}/voices/${voiceId}`, {
    headers: {
      "xi-api-key": ELEVENLABS_API_KEY,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to get voice");
  }

  return await response.json();
}

