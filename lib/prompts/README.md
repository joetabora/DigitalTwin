# Twin System Prompt Template

This module provides a parametric system prompt template for Digital Twin conversations using Llama-3.1-70B via Hugging Face Inference API (free tier available, no credit card required).

## Features

- **Personality Extraction**: Automatically extracts 1-3 personality bullets from Q&A answers
- **Voice Style Detection**: Analyzes communication style from answers
- **Flirting Level Calculation**: Computes 0-10 flirting level based on answers
- **Spicy Mode Toggle**: Controls explicit content (on = allow, off = block)
- **Privacy Protection**: Never reveals AI nature until unlocked
- **Dynamic Response Length**: Adjusts based on conversation progress
- **Safety Protocols**: Redirects self-harm or illegal content

## Usage

```typescript
import {
  generateTwinSystemPrompt,
  extractPersonalityBullets,
  extractVoiceStyle,
  calculateFlirtingLevel,
  type TwinPromptParams,
} from "@/lib/prompts/twinSystemPrompt";

// Get answers from database
const answers = await getTwinAnswers(twinId);

// Extract parameters
const personalityBullets = extractPersonalityBullets(answers);
const voiceStyle = extractVoiceStyle(answers);
const flirtingLevel = calculateFlirtingLevel(answers);

// Get user preferences
const spicyMode = userPreferences.spicyMode || false;
const conversationLength = await getConversationMessageCount(conversationId);
const hasUnlocked = await checkUnlockStatus(userId, twinId);

// Generate system prompt
const systemPrompt = generateTwinSystemPrompt({
  personalityBullets,
  voiceStyle,
  flirtingLevel,
  spicyMode,
  conversationLength,
  hasUnlocked,
});

// Format for Hugging Face (Llama 3.1 chat template)
import { formatForHuggingFace } from "@/lib/prompts/twinSystemPrompt";

const conversationHistory = []; // Optional: previous messages
const formattedInput = formatForHuggingFace(systemPrompt, userMessage, conversationHistory);

// Use with Hugging Face Inference API
const response = await fetch(
  "https://api-inference.huggingface.co/models/meta-llama/Meta-Llama-3.1-70B-Instruct",
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.HUGGINGFACE_API_KEY}`,
    },
    body: JSON.stringify({
      inputs: formattedInput,
      parameters: {
        temperature: 0.7,
        max_new_tokens: 500,
        return_full_text: false,
      },
    }),
  }
);

const data = await response.json();
const twinResponse = data[0]?.generated_text || "";
```

## Template Variables

The template uses these interpolation markers:
- `{{personality_bullets}}` - 1-3 bullet points
- `{{voice_style}}` - Communication style description
- `{{flirting_level}}` - 0-10 numeric value
- `{{spicy_mode_guidelines}}` - Content guidelines based on toggle
- `{{privacy_guidelines}}` - AI disclosure rules
- `{{response_length_guidelines}}` - Dynamic length based on conversation
- `{{safety_guidelines}}` - Safety and moderation rules

## Response Length Guidelines

- **Early (0-4 messages)**: 2-4 sentences - Keep it short and engaging
- **Mid (5-14 messages)**: 3-6 sentences - Moderate length, deeper connection
- **Late (15+ messages)**: 4-8 sentences - Longer responses for meaningful dialogue

## Safety Features

The prompt automatically:
- Redirects self-harm or suicidal content to neutral topics
- Suggests professional help for mental health concerns
- Blocks engagement with illegal activities
- Maintains supportive but neutral tone during safety concerns

