/**
 * ElevenLabs Voice Cloning Usage Examples
 * 
 * This file demonstrates how to use the voice cloning API endpoints
 */

/**
 * Example 1: Create voice clone after training
 * 
 * Call this after user completes training and has 5 voice clips uploaded
 */
export async function exampleCreateVoice(twinId: string) {
  const response = await fetch("/api/voice/create-voice", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      twinId,
      voiceClips: [
        // These should match the clips stored in twin_voice_clips table
      ],
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error);
  }

  const { voiceId } = await response.json();
  console.log("Voice clone created:", voiceId);
  return voiceId;
}

/**
 * Example 2: Synthesize speech from LLM response
 * 
 * Use this in the chat flow to convert text responses to speech
 */
export async function exampleSynthesize(twinId: string, text: string) {
  const response = await fetch("/api/voice/synthesize", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      twinId,
      text,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error);
  }

  const { audioUrl } = await response.json();
  
  // Play audio in browser
  const audio = new Audio(audioUrl);
  audio.play();
  
  return audioUrl;
}

/**
 * Example 3: Complete flow in chat
 * 
 * After getting LLM response, synthesize and play
 */
export async function exampleChatWithVoice(
  twinId: string,
  llmResponse: string
) {
  try {
    // Synthesize the LLM response
    const audioUrl = await exampleSynthesize(twinId, llmResponse);
    
    // Return both text and audio URL
    return {
      text: llmResponse,
      audioUrl,
    };
  } catch (error) {
    console.error("Voice synthesis failed, returning text only:", error);
    return {
      text: llmResponse,
      audioUrl: null,
    };
  }
}

/**
 * Example 4: Upload voice clip during training
 * 
 * This is handled automatically by the VoiceStep component,
 * but here's the API call if needed directly
 */
export async function exampleUploadVoiceClip(audioBlob: Blob, index: number) {
  const formData = new FormData();
  formData.append("audio", audioBlob, `clip_${index}.webm`);
  formData.append("index", index.toString());

  const response = await fetch("/api/voice/upload", {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error("Upload failed");
  }

  const { storagePath, url } = await response.json();
  return { storagePath, url };
}

