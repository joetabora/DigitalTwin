"use client";

import Link from "next/link";
import { useUser, SignInButton } from "@clerk/nextjs";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  const { isSignedIn } = useUser();

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] px-4">
      <div className="max-w-4xl mx-auto text-center space-y-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="space-y-4"
        >
          <h1 className="text-5xl md:text-6xl font-bold tracking-tight">
            Welcome to{" "}
            <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
              DigitalTwin
            </span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Train and interact with your digital twin. Experience the future of
            personalized AI assistance.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="flex flex-col sm:flex-row gap-4 justify-center items-center"
        >
          {isSignedIn ? (
            <>
              <Link href="/dashboard/training">
                <Button size="lg" className="text-lg px-8">
                  Start Twin Training
                </Button>
              </Link>
              <Link href="/dashboard">
                <Button variant="outline" size="lg" className="text-lg px-8">
                  Go to Dashboard
                </Button>
              </Link>
            </>
          ) : (
            <>
              <SignInButton mode="modal">
                <Button size="lg" className="text-lg px-8">
                  Get Started
                </Button>
              </SignInButton>
              <Link href="/dashboard/training">
                <Button variant="outline" size="lg" className="text-lg px-8">
                  Start Twin Training
                </Button>
              </Link>
            </>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16"
        >
          <div className="p-6 rounded-lg border border-border bg-card">
            <h3 className="text-xl font-semibold mb-2">Personalized</h3>
            <p className="text-muted-foreground">
              Your digital twin learns from your unique patterns and preferences.
            </p>
          </div>
          <div className="p-6 rounded-lg border border-border bg-card">
            <h3 className="text-xl font-semibold mb-2">Secure</h3>
            <p className="text-muted-foreground">
              Built with enterprise-grade security and privacy protection.
            </p>
          </div>
          <div className="p-6 rounded-lg border border-border bg-card">
            <h3 className="text-xl font-semibold mb-2">Intelligent</h3>
            <p className="text-muted-foreground">
              Powered by advanced AI to provide meaningful interactions.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

