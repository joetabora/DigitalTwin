import { createServerClient } from "@/lib/supabaseClient";

/**
 * Send unlock notifications (push + email) to both users
 * Triggers server event "real_unlocked"
 */
export async function sendUnlockNotifications(
  conversationId: string,
  userAClerkId: string,
  userBClerkId: string,
  userAEmail: string,
  userBEmail: string
): Promise<void> {
  try {
    const supabase = await createServerClient();

    // Send push notifications via Supabase Realtime broadcast
    // This will be received by clients subscribed to the conversation channel
    const channel = supabase.channel(`conversation:${conversationId}`);
    
    await channel.send({
      type: "broadcast",
      event: "real_unlocked",
      payload: {
        conversationId,
        message: "Your twin got you a match!",
        timestamp: new Date().toISOString(),
      },
    });

    // Send email notifications (using Supabase Edge Function or external service)
    // For now, we'll use a simple approach - you can integrate with Resend, SendGrid, etc.
    await sendEmailNotification(userAEmail, "Your twin got you a match!");
    await sendEmailNotification(userBEmail, "Your twin got you a match!");

    // You can also use Clerk's email service if available
    // Or integrate with a service like Resend, SendGrid, etc.
  } catch (error) {
    console.error("Error sending unlock notifications:", error);
  }
}

/**
 * Send email notification
 * TODO: Integrate with your email service (Resend, SendGrid, etc.)
 */
async function sendEmailNotification(email: string, message: string): Promise<void> {
  // Placeholder - integrate with your email service
  console.log(`Email to ${email}: ${message}`);
  
  // Example with Resend (uncomment and configure):
  // const resend = new Resend(process.env.RESEND_API_KEY);
  // await resend.emails.send({
  //   from: 'noreply@digitaltwin.com',
  //   to: email,
  //   subject: 'Your twin got you a match!',
  //   html: `<p>${message}</p>`,
  // });
}

