"use client";

import Link from "next/link";
import { useUser, SignInButton, SignOutButton } from "@clerk/nextjs";
import { motion } from "framer-motion";

export function Nav() {
  const { isSignedIn, user } = useUser();

  return (
    <nav className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Link href="/" className="text-xl font-bold">
            DigitalTwin
          </Link>
        </motion.div>

        <div className="flex items-center gap-4">
          {isSignedIn ? (
            <>
              <Link
                href="/dashboard"
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Dashboard
              </Link>
              <Link
                href="/pricing"
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Pricing
              </Link>
              <Link
                href="/admin/moderation"
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Moderation
              </Link>
              <Link
                href="/admin/shop"
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Admin Shop
              </Link>
              <Link
                href="/leaderboard"
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Leaderboard
              </Link>
              <Link
                href="/shop"
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Shop
              </Link>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">
                  {user?.firstName || user?.emailAddresses[0]?.emailAddress}
                </span>
                <SignOutButton>
                  <button className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">
                    Sign Out
                  </button>
                </SignOutButton>
              </div>
            </>
          ) : (
            <SignInButton mode="modal">
              <button className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">
                Sign In
              </button>
            </SignInButton>
          )}
        </div>
      </div>
    </nav>
  );
}

