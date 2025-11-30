import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabaseClient";
import {
  generateTwinSystemPrompt,
  extractPersonalityBullets,
  extractVoiceStyle,
  calculateFlirtingLevel,
  formatForHuggingFace,
} from "@/lib/prompts/twinSystemPrompt";
import { getMemorySummaries } from "@/lib/chat/memory";
import { generateEmbedding } from "@/lib/chat/embeddings";
import { generateConversationSummary } from "@/lib/chat/summary";
import { moderateContent, getNeutralFallback } from "@/lib/moderation/moderation";
import {
  escalateToModerationQueue,
  logModerationDecision,
  shouldBlockContent,
} from "@/lib/moderation/escalation";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { conversationId, userMessage, senderTwinId, otherTwinId } =
      await request.json();

    if (!conversationId || !userMessage || !senderTwinId || !otherTwinId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const supabase = await createServerClient();

    // Get conversation
    const { data: conversation, error: convError } = await supabase
      .from("conversations")
      .select("*")
      .eq("id", conversationId)
      .single();

    if (convError || !conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    // Get other twin's answers for system prompt
    const { data: answers } = await supabase
      .from("twin_questions_answers")
      .select("q_key, answer")
      .eq("twin_id", otherTwinId);

    const answersMap: Record<string, { q_key: string; answer: string | string[]; isSpicy?: boolean }> = {};
    answers?.forEach((a) => {
      try {
        const answerValue = JSON.parse(a.answer);
        answersMap[a.q_key] = {
          q_key: a.q_key,
          answer: Array.isArray(answerValue) ? answerValue : a.answer,
          isSpicy: false, // You might want to track this
        };
      } catch {
        answersMap[a.q_key] = {
          q_key: a.q_key,
          answer: a.answer,
          isSpicy: false,
        };
      }
    });

    // Get conversation history
    const { data: historyMessages } = await supabase
      .from("messages")
      .select("sender_type, sender_id, content")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true })
      .limit(20); // Last 20 messages

    const conversationHistory = historyMessages?.map((msg) => ({
      role: msg.sender_type === "twin" ? "assistant" : "user",
      content: msg.content,
    })) || [];

    // Get memory summaries (vector search)
    const memorySummaries = await getMemorySummaries(otherTwinId, 3);

    // Build system prompt
    const personalityBullets = extractPersonalityBullets(answersMap);
    const voiceStyle = extractVoiceStyle(answersMap);
    const flirtingLevel = calculateFlirtingLevel(answersMap);

    // Get user preferences (spicy mode, etc.) - you might want to store this
    const spicyMode = false; // TODO: Get from user preferences
    const hasUnlocked = conversation.state === "unlocked";

    const systemPrompt = generateTwinSystemPrompt({
      personalityBullets,
      voiceStyle,
      flirtingLevel,
      spicyMode,
      conversationLength: conversationHistory.length,
      hasUnlocked,
    });

    // Add memory context to system prompt
    const memoryContext =
      memorySummaries.length > 0
        ? `\n\nRELEVANT MEMORIES:\n${memorySummaries.map((m, i) => `${i + 1}. ${m.summary}`).join("\n")}`
        : "";

    const fullSystemPrompt = systemPrompt + memoryContext;

    // Format for Hugging Face
    const formattedInput = formatForHuggingFace(
      fullSystemPrompt,
      userMessage,
      conversationHistory
    );

    // Call Hugging Face API
    const huggingFaceApiKey = process.env.HUGGINGFACE_API_KEY;
    if (!huggingFaceApiKey) {
      return NextResponse.json(
        { error: "Hugging Face API key not configured" },
        { status: 500 }
      );
    }

    const hfResponse = await fetch(
      "https://api-inference.huggingface.co/models/meta-llama/Meta-Llama-3.1-70B-Instruct",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${huggingFaceApiKey}`,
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

    if (!hfResponse.ok) {
      const errorData = await hfResponse.text();
      console.error("Hugging Face error:", errorData);
      return NextResponse.json(
        { error: "Failed to get AI response" },
        { status: 500 }
      );
    }

    const hfData = await hfResponse.json();
    let aiResponse = hfData[0]?.generated_text?.trim() || "I'm having trouble responding right now. Can you try again?";

    // Moderate AI response
    const moderationResult = await moderateContent(aiResponse);

    // Get user preferences (spicy_mode, subscription tier)
    const { data: userData } = await supabase
      .from("users")
      .select("id, subscription_tier")
      .eq("clerk_id", userId)
      .single();

    // Get twin profile for spicy_mode
    const { data: twinData } = await supabase
      .from("twins")
      .select("profile_json")
      .eq("id", otherTwinId)
      .single();

    const spicyMode = (twinData?.profile_json as any)?.is18Plus || false;
    const userTier = userData?.subscription_tier || null;

    // Check if content should be blocked
    const blockDecision = shouldBlockContent(
      moderationResult.category,
      spicyMode,
      userTier
    );

    // Log moderation decision (will update with message_id after insert)
    const logAction = blockDecision.block
      ? blockDecision.escalate
        ? "escalated"
        : "blocked"
      : "allowed";

    // Handle blocking/escalation
    if (blockDecision.block) {
      if (blockDecision.escalate) {
        // Escalate to moderation queue (will be inserted after message is created)
        // For now, replace with neutral fallback
        aiResponse = getNeutralFallback(moderationResult.category);
      } else {
        // Block and replace with neutral response
        aiResponse = getNeutralFallback(moderationResult.category);
      }
    } else if (blockDecision.requireTier) {
      // NSFW content requires Twin+ subscription
      aiResponse = "This content requires a Twin+ subscription. Please upgrade to access adult content.";
    }

    // Generate embedding for the user message
    const userEmbedding = await generateEmbedding(userMessage);

    // Save AI message to database
    const { data: aiMessage, error: msgError } = await supabase
      .from("messages")
      .insert({
        conversation_id: conversationId,
        sender_type: "twin",
        sender_id: otherTwinId,
        content: aiResponse,
      })
      .select()
      .single();

    // Log moderation decision after message is created
    if (aiMessage) {
      await logModerationDecision(
        aiMessage.id,
        conversationId,
        hfData[0]?.generated_text?.trim() || aiResponse, // Original response
        moderationResult.category,
        moderationResult.confidence,
        logAction,
        spicyMode,
        userTier
      );

      // If content was escalated, add to moderation queue
      if (blockDecision.escalate) {
        await escalateToModerationQueue(
          aiMessage.id,
          conversationId,
          hfData[0]?.generated_text?.trim() || aiResponse, // Original response
          moderationResult.category,
          moderationResult.confidence
        );
      }
    }

    // Save user message with embedding (update the previous insert)
    if (userEmbedding) {
      // Get the user message we inserted earlier
      const { data: userMsgs } = await supabase
        .from("messages")
        .select("id")
        .eq("conversation_id", conversationId)
        .eq("sender_type", "human")
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      if (userMsgs) {
        // Update with embedding (pgvector format)
        await supabase
          .from("messages")
          .update({
            embedding: `[${userEmbedding.join(",")}]`,
          })
          .eq("id", userMsgs.id);
      }
    }

    if (msgError) {
      console.error("Error saving message:", msgError);
    }

    // Check if we need to generate a summary (every 10 messages)
    const messageCount = (historyMessages?.length || 0) + 2; // +2 for user and AI messages just added
    if (messageCount % 10 === 0) {
      // Generate summary in background (don't wait)
      generateConversationSummary(conversationId, otherTwinId).catch(
        console.error
      );
    }

    return NextResponse.json({ message: aiMessage });
  } catch (error) {
    console.error("Error processing message:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}


