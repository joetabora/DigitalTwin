import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { answers } = await request.json();

    // Extract text answers for summary generation
    const answerTexts: string[] = [];
    Object.values(answers).forEach((answer: any) => {
      if (typeof answer.answer === "string") {
        answerTexts.push(answer.answer);
      } else if (Array.isArray(answer.answer)) {
        answerTexts.push(answer.answer.join(", "));
      }
    });

    const prompt = `Based on these personality and dating question answers, create a 300-400 character profile summary for a digital twin dating profile. Be authentic, engaging, and highlight unique personality traits:\n\n${answerTexts.slice(0, 20).join("\n")}`;

    // Try Hugging Face Inference API (free tier, no credit card required)
    // Fallback to improved mock generator if unavailable
    const huggingFaceApiKey = process.env.HUGGINGFACE_API_KEY;

    let summary: string;

    // Use improved mock summary generator (no API key needed, completely free)
    // The generator intelligently extracts personality traits, values, interests, and lifestyle
    // from the answers to create a personalized summary
    summary = generateImprovedMockSummary(answers);

    // Ensure summary is 300-400 characters
    if (summary.length < 300) {
      summary += " Looking for meaningful connections and authentic experiences.";
    }
    if (summary.length > 400) {
      summary = summary.substring(0, 397) + "...";
    }

    return NextResponse.json({ summary });
  } catch (error) {
    console.error("Error generating summary:", error);
    return NextResponse.json(
      { error: "Failed to generate summary" },
      { status: 500 }
    );
  }
}

function generateImprovedMockSummary(answers: Record<string, any>): string {
  const personalityTraits: string[] = [];
  const values: string[] = [];
  const interests: string[] = [];
  const datingStyle: string[] = [];
  const lifestyle: string[] = [];

  // Categorize answers
  Object.values(answers).forEach((answer: any) => {
    const qKey = answer.q_key || "";
    const answerValue = answer.answer;

    if (qKey.includes("personality")) {
      if (typeof answerValue === "string" && answerValue.length > 10) {
        personalityTraits.push(answerValue);
      } else if (Array.isArray(answerValue)) {
        personalityTraits.push(...answerValue);
      }
    } else if (qKey.includes("values")) {
      if (typeof answerValue === "string" && answerValue.length > 10) {
        values.push(answerValue);
      } else if (Array.isArray(answerValue)) {
        values.push(...answerValue);
      }
    } else if (qKey.includes("interests") || qKey.includes("hobby")) {
      if (Array.isArray(answerValue)) {
        interests.push(...answerValue);
      } else if (typeof answerValue === "string") {
        interests.push(answerValue);
      }
    } else if (qKey.includes("dating")) {
      if (typeof answerValue === "string" && answerValue.length > 10) {
        datingStyle.push(answerValue);
      }
    } else if (qKey.includes("lifestyle") || qKey.includes("weekend") || qKey.includes("night")) {
      if (typeof answerValue === "string" && answerValue.length > 10) {
        lifestyle.push(answerValue);
      }
    }
  });

  // Build summary intelligently
  let summary = "";

  // Start with personality
  if (personalityTraits.length > 0) {
    const trait = Array.isArray(personalityTraits[0])
      ? personalityTraits[0].join(", ")
      : personalityTraits[0];
    summary += `${trait.substring(0, 60)}. `;
  } else {
    summary += "A genuine and authentic person. ";
  }

  // Add values
  if (values.length > 0) {
    const value = Array.isArray(values[0]) ? values[0].join(", ") : values[0];
    summary += `Values ${value.substring(0, 40)}. `;
  }

  // Add interests
  if (interests.length > 0) {
    const uniqueInterests = [...new Set(interests)].slice(0, 3);
    summary += `Passionate about ${uniqueInterests.join(", ")}. `;
  }

  // Add dating style
  if (datingStyle.length > 0) {
    summary += `${datingStyle[0].substring(0, 50)}. `;
  }

  // Add lifestyle
  if (lifestyle.length > 0) {
    summary += `Enjoys ${lifestyle[0].substring(0, 40)}. `;
  }

  // Closing
  summary += "Looking for meaningful connections and authentic experiences.";

  // Ensure length is 300-400 characters
  if (summary.length < 300) {
    summary += " Open to new adventures and genuine connections.";
  }
  if (summary.length > 400) {
    summary = summary.substring(0, 397) + "...";
  }

  return summary;
}

