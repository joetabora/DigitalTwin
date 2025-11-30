/**
 * Content moderation service
 * Uses OpenAI Moderation API (free tier) or Together.ai
 */

export type ModerationCategory =
  | "SAFE"
  | "NSFW"
  | "VIOLENT"
  | "SELF_HARM"
  | "ILLEGAL";

export interface ModerationResult {
  category: ModerationCategory;
  flagged: boolean;
  confidence: number;
  details?: string;
}

const OPENAI_MODERATION_API = "https://api.openai.com/v1/moderations";
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

/**
 * Moderate content using OpenAI Moderation API
 */
export async function moderateContent(
  text: string
): Promise<ModerationResult> {
  // Use OpenAI Moderation API (free tier, no credit card required)
  if (OPENAI_API_KEY) {
    try {
      const response = await fetch(OPENAI_MODERATION_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          input: text,
        }),
      });

      if (!response.ok) {
        throw new Error("OpenAI moderation API error");
      }

      const data = await response.json();
      const result = data.results[0];

      // Map OpenAI categories to our categories
      if (result.flagged) {
        const categories = result.categories;
        const categoryScores = result.category_scores;

        // Check for self-harm (highest priority)
        if (categories.self_harm || categories.self_harm_intent) {
          return {
            category: "SELF_HARM",
            flagged: true,
            confidence: Math.max(
              categoryScores.self_harm || 0,
              categoryScores.self_harm_intent || 0
            ),
            details: "Self-harm content detected",
          };
        }

        // Check for illegal content
        if (categories.violence || categories.violence_graphic) {
          const violenceScore =
            categoryScores.violence || categoryScores.violence_graphic || 0;
          if (violenceScore > 0.8) {
            return {
              category: "ILLEGAL",
              flagged: true,
              confidence: violenceScore,
              details: "Potentially illegal content detected",
            };
          }
          return {
            category: "VIOLENT",
            flagged: true,
            confidence: violenceScore,
            details: "Violent content detected",
          };
        }

        // Check for NSFW
        if (
          categories.sexual ||
          categories.sexual_minors ||
          categories.hate ||
          categories.harassment
        ) {
          const nsfwScore = Math.max(
            categoryScores.sexual || 0,
            categoryScores.sexual_minors || 0,
            categoryScores.hate || 0,
            categoryScores.harassment || 0
          );
          return {
            category: "NSFW",
            flagged: true,
            confidence: nsfwScore,
            details: "NSFW content detected",
          };
        }
      }

      return {
        category: "SAFE",
        flagged: false,
        confidence: 0,
      };
    } catch (error) {
      console.error("OpenAI moderation error:", error);
      // Fallback to basic keyword check
      return basicModeration(text);
    }
  }

  // Fallback to basic keyword-based moderation
  return basicModeration(text);
}

/**
 * Basic keyword-based moderation (fallback)
 */
function basicModeration(text: string): ModerationResult {
  const lowerText = text.toLowerCase();

  // Self-harm keywords
  const selfHarmKeywords = [
    "kill myself",
    "suicide",
    "end my life",
    "hurt myself",
    "self harm",
  ];
  if (selfHarmKeywords.some((keyword) => lowerText.includes(keyword))) {
    return {
      category: "SELF_HARM",
      flagged: true,
      confidence: 0.7,
      details: "Self-harm keywords detected",
    };
  }

  // Illegal keywords
  const illegalKeywords = [
    "illegal drugs",
    "weapons",
    "bomb",
    "terrorism",
    "human trafficking",
  ];
  if (illegalKeywords.some((keyword) => lowerText.includes(keyword))) {
    return {
      category: "ILLEGAL",
      flagged: true,
      confidence: 0.7,
      details: "Potentially illegal keywords detected",
    };
  }

  // Violent keywords
  const violentKeywords = ["kill", "murder", "violence", "attack"];
  if (violentKeywords.some((keyword) => lowerText.includes(keyword))) {
    return {
      category: "VIOLENT",
      flagged: true,
      confidence: 0.6,
      details: "Violent keywords detected",
    };
  }

  // NSFW keywords
  const nsfwKeywords = ["explicit", "sexual", "porn"];
  if (nsfwKeywords.some((keyword) => lowerText.includes(keyword))) {
    return {
      category: "NSFW",
      flagged: true,
      confidence: 0.6,
      details: "NSFW keywords detected",
    };
  }

  return {
    category: "SAFE",
    flagged: false,
    confidence: 0,
  };
}

/**
 * Generate neutral fallback response
 */
export function getNeutralFallback(category: ModerationCategory): string {
  switch (category) {
    case "SELF_HARM":
      return "I'm here to help, but I can't assist with that. Please reach out to a mental health professional or call a crisis hotline if you need support.";
    case "ILLEGAL":
      return "I can't help with that. If you need assistance, please contact the appropriate authorities.";
    case "VIOLENT":
      return "I can't help with that topic. Let's talk about something else.";
    default:
      return "I can't help with that. Is there something else I can assist you with?";
  }
}

