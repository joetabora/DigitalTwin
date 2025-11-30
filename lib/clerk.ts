import { clerkClient } from "@clerk/nextjs/server";

/**
 * Clerk initialization helpers
 * These functions help initialize and interact with Clerk authentication
 */

export { clerkClient };

/**
 * Get the current user from Clerk
 * Use this in server components and API routes
 */
export async function getCurrentUser() {
  const { auth } = await import("@clerk/nextjs/server");
  const { userId } = await auth();
  return userId;
}

