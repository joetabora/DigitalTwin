/**
 * Generate a polite rejection message for Ghost Mode
 */

export async function generateRejectionMessage(
  otherTwinId: string
): Promise<string> {
  // Generate a polite, generic rejection message
  // You could make this more personalized based on the conversation
  const messages = [
    "Thank you for the conversation. I don't think we're the right match, but I wish you the best in finding someone special.",
    "I appreciate getting to know you, but I don't feel we're compatible. Good luck with your search!",
    "Thanks for chatting! I don't think we're a good fit, but I hope you find what you're looking for.",
    "I enjoyed our conversation, but I don't see this going further. Best of luck to you!",
  ];

  // Pick a random message (or you could use AI to generate one)
  const randomMessage = messages[Math.floor(Math.random() * messages.length)];

  return randomMessage;
}

