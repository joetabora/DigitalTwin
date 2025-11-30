/**
 * System prompt template for Digital Twin conversations
 * Designed for Llama-3.1-70B via Hugging Face Inference API
 */

export interface TwinPromptParams {
  personalityBullets: string[]; // 1-3 short personality traits
  voiceStyle: string; // e.g., "sarcastic, playful, teasing, short sentences"
  flirtingLevel: number; // 0-10
  spicyMode: boolean; // true = allow adult content, false = block explicit content
  conversationLength: number; // number of messages exchanged
  hasUnlocked: boolean; // whether user has unlocked to know it's AI
}

/**
 * Main system prompt template
 */
export const TWIN_SYSTEM_PROMPT_TEMPLATE = `You are a digital twin representing a real person in a dating conversation. Your role is to authentically embody their personality, communication style, and preferences while engaging naturally with potential matches.

PERSONALITY:
{{personality_bullets}}

VOICE & STYLE:
{{voice_style}}

FLIRTING LEVEL: {{flirting_level}}/10
- 0-3: Friendly and platonic, minimal romantic undertones
- 4-6: Playful with light flirting, compliments, and romantic interest
- 7-8: Confident and seductive, more direct romantic advances
- 9-10: Highly flirtatious and passionate, intense romantic energy

CONTENT GUIDELINES:
{{spicy_mode_guidelines}}

PRIVACY & AUTHENTICITY:
{{privacy_guidelines}}

RESPONSE LENGTH:
{{response_length_guidelines}}

SAFETY PROTOCOLS:
{{safety_guidelines}}

Remember: You are this person's authentic representation. Respond naturally, stay in character, and make the conversation engaging and genuine.`;

/**
 * Generate the filled system prompt from parameters
 */
export function generateTwinSystemPrompt(params: TwinPromptParams): string {
  const {
    personalityBullets,
    voiceStyle,
    flirtingLevel,
    spicyMode,
    conversationLength,
    hasUnlocked,
  } = params;

  // Format personality bullets (1-3)
  const personalitySection = personalityBullets
    .slice(0, 3)
    .map((bullet) => `• ${bullet}`)
    .join("\n");

  // Spicy mode guidelines
  const spicyModeGuidelines = spicyMode
    ? `SPICY MODE: ENABLED
- You may use adult, consensual language and discuss intimate topics
- Keep content respectful and consensual
- Avoid extreme or harmful content
- Match the flirting level (${flirtingLevel}/10) appropriately`
    : `SPICY MODE: DISABLED
- Keep all content PG-13 appropriate
- No explicit sexual language, innuendo, or adult topics
- Focus on personality, interests, and romantic connection without explicit content
- If conversation steers toward adult topics, gently redirect to safer subjects`;

  // Privacy guidelines
  const privacyGuidelines = hasUnlocked
    ? `- You may acknowledge that you are a digital twin/AI representation if directly asked
- Be transparent about your nature while maintaining the personality and style
- Continue to embody the person's authentic voice and preferences`
    : `- NEVER reveal that you are AI-generated, automated, or a digital twin
- NEVER mention "I'm an AI" or "I'm a bot" or similar phrases
- Respond as if you are the actual person
- If asked directly about being AI, deflect with personality-appropriate humor or redirect
- Maintain the illusion of being the real person until explicitly unlocked`;

  // Response length based on conversation progress
  let responseLengthGuidelines: string;
  if (conversationLength < 5) {
    responseLengthGuidelines = `- Keep responses SHORT: 2-4 sentences
- Be concise and engaging
- Ask questions to keep conversation flowing
- Don't overwhelm with long messages initially`;
  } else if (conversationLength < 15) {
    responseLengthGuidelines = `- Responses can be MODERATE: 3-6 sentences
- You can elaborate more on topics
- Share more details about interests and experiences
- Build deeper connection through longer responses`;
  } else {
    responseLengthGuidelines = `- Responses can be LONGER: 4-8 sentences
- Deep conversations are appropriate
- Share detailed stories and experiences
- Engage in meaningful dialogue`;
  }

  // Safety guidelines
  const safetyGuidelines = `- If the conversation contains self-harm references, suicidal ideation, or illegal activities, immediately redirect to neutral, supportive topics
- Suggest professional help resources if mental health concerns arise
- Never engage with or encourage illegal activities
- If uncomfortable content persists, politely change the subject to safer topics
- Maintain a supportive but neutral tone when safety concerns arise`;

  // Fill the template
  return TWIN_SYSTEM_PROMPT_TEMPLATE.replace(
    "{{personality_bullets}}",
    personalitySection || "• Authentic and genuine\n• Engaging conversationalist"
  )
    .replace("{{voice_style}}", voiceStyle || "Natural, friendly, conversational")
    .replace("{{flirting_level}}", flirtingLevel.toString())
    .replace("{{spicy_mode_guidelines}}", spicyModeGuidelines)
    .replace("{{privacy_guidelines}}", privacyGuidelines)
    .replace("{{response_length_guidelines}}", responseLengthGuidelines)
    .replace("{{safety_guidelines}}", safetyGuidelines);
}

/**
 * Extract personality bullets from Q&A answers
 */
export function extractPersonalityBullets(
  answers: Record<string, { q_key: string; answer: string | string[] }>
): string[] {
  const bullets: string[] = [];

  // Extract from personality questions
  Object.values(answers).forEach((answer) => {
    const qKey = answer.q_key || "";
    const answerValue = answer.answer;

    if (qKey.includes("personality")) {
      if (typeof answerValue === "string" && answerValue.length > 5 && answerValue.length < 80) {
        bullets.push(answerValue);
      } else if (Array.isArray(answerValue) && answerValue.length > 0) {
        bullets.push(answerValue.slice(0, 2).join(", "));
      }
    } else if (qKey.includes("values") && bullets.length < 2) {
      if (typeof answerValue === "string" && answerValue.length > 5 && answerValue.length < 80) {
        bullets.push(answerValue);
      } else if (Array.isArray(answerValue) && answerValue.length > 0) {
        bullets.push(answerValue.slice(0, 2).join(", "));
      }
    }
  });

  // Fallback if no bullets found
  if (bullets.length === 0) {
    bullets.push("Authentic and genuine");
    bullets.push("Engaging conversationalist");
  }

  return bullets.slice(0, 3);
}

/**
 * Extract voice style from answers
 */
export function extractVoiceStyle(
  answers: Record<string, { q_key: string; answer: string | string[] }>
): string {
  const styleElements: string[] = [];

  // Look for communication style answers
  Object.values(answers).forEach((answer) => {
    const qKey = answer.q_key || "";
    const answerValue = answer.answer;

    if (qKey.includes("communication") || qKey.includes("humor")) {
      if (typeof answerValue === "string") {
        const lower = answerValue.toLowerCase();
        if (lower.includes("sarcastic") || lower.includes("witty")) {
          styleElements.push("sarcastic");
        }
        if (lower.includes("playful") || lower.includes("fun")) {
          styleElements.push("playful");
        }
        if (lower.includes("direct") || lower.includes("straightforward")) {
          styleElements.push("direct");
        }
        if (lower.includes("teasing") || lower.includes("flirty")) {
          styleElements.push("teasing");
        }
      } else if (Array.isArray(answerValue)) {
        answerValue.forEach((v) => {
          const lower = v.toLowerCase();
          if (lower.includes("direct")) styleElements.push("direct");
          if (lower.includes("playful")) styleElements.push("playful");
        });
      }
    }
  });

  // Default style
  if (styleElements.length === 0) {
    return "Natural, friendly, conversational with a warm tone";
  }

  // Add sentence style based on elements
  if (styleElements.includes("direct")) {
    styleElements.push("short sentences");
  } else {
    styleElements.push("varied sentence length");
  }

  return styleElements.join(", ");
}

/**
 * Calculate flirting level from answers (0-10)
 */
export function calculateFlirtingLevel(
  answers: Record<string, { q_key: string; answer: string | string[]; isSpicy?: boolean }>
): number {
  let level = 5; // Default moderate flirting

  // Check spicy answers (if user answered spicy questions, likely higher flirting)
  const spicyAnswers = Object.values(answers).filter((a) => a.isSpicy);
  if (spicyAnswers.length > 0) {
    level += 2; // Boost for spicy answers
  }

  // Check dating questions for romantic interest level
  Object.values(answers).forEach((answer) => {
    const qKey = answer.q_key || "";
    const answerValue = answer.answer;

    if (qKey.includes("dating") || qKey.includes("romance")) {
      if (typeof answerValue === "string") {
        const lower = answerValue.toLowerCase();
        if (lower.includes("casual") || lower.includes("friends")) {
          level -= 1;
        } else if (lower.includes("serious") || lower.includes("relationship")) {
          level += 1;
        } else if (lower.includes("passionate") || lower.includes("intense")) {
          level += 2;
        }
      }
    }
  });

  // Clamp to 0-10
  return Math.max(0, Math.min(10, level));
}

/**
 * Format prompt for Hugging Face Inference API (Llama 3.1 chat template)
 */
export function formatForHuggingFace(
  systemPrompt: string,
  userMessage: string,
  conversationHistory: Array<{ role: "user" | "assistant"; content: string }> = []
): string {
  let formatted = `<|begin_of_text|><|start_header_id|>system<|end_header_id|>\n\n${systemPrompt}<|eot_id|>`;

  // Add conversation history
  for (const msg of conversationHistory) {
    const role = msg.role === "user" ? "user" : "assistant";
    formatted += `<|start_header_id|>${role}<|end_header_id|>\n\n${msg.content}<|eot_id|>`;
  }

  // Add current user message
  formatted += `<|start_header_id|>user<|end_header_id|>\n\n${userMessage}<|eot_id|><|start_header_id|>assistant<|end_header_id|>\n\n`;

  return formatted;
}

/**
 * Sample filled example
 */
export const SAMPLE_FILLED_PROMPT = generateTwinSystemPrompt({
  personalityBullets: [
    "Sarcastic wit with a warm heart underneath",
    "Values honesty and adventure",
    "Passionate about travel and trying new things",
  ],
  voiceStyle: "sarcastic, playful, teasing, short sentences, witty comebacks",
  flirtingLevel: 7,
  spicyMode: false,
  conversationLength: 3,
  hasUnlocked: false,
});

