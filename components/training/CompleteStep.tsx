"use client";

import { useEffect, useRef } from "react";
import { CheckCircle2, Sparkles } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent } from "@/components/ui/card";
import confetti from "canvas-confetti";

interface CompleteStepProps {
  progress: number;
}

export function CompleteStep({ progress }: CompleteStepProps) {
  const confettiTriggered = useRef(false);

  useEffect(() => {
    if (progress >= 100 && !confettiTriggered.current) {
      confettiTriggered.current = true;
      const duration = 3000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

      function randomInRange(min: number, max: number) {
        return Math.random() * (max - min) + min;
      }

      const interval = setInterval(() => {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
          return clearInterval(interval);
        }

        const particleCount = 50 * (timeLeft / duration);
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
        });
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
        });
      }, 250);
    }
  }, [progress]);

  return (
    <div className="space-y-6">
      <div className="text-center space-y-4">
        <div className="flex justify-center">
          <div className="relative">
            <CheckCircle2 className="h-24 w-24 text-green-500" />
            <Sparkles className="h-12 w-12 text-yellow-400 absolute -top-2 -right-2 animate-pulse" />
          </div>
        </div>
        <h2 className="text-3xl font-bold">Training Complete!</h2>
        <p className="text-muted-foreground text-lg">
          Your digital twin is being activated...
        </p>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Progress</span>
              <span className="text-sm text-muted-foreground">
                {Math.round(progress)}%
              </span>
            </div>
            <Progress value={progress} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <div className="space-y-2">
            <h3 className="font-semibold">What's Next?</h3>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground">
              <li>Your twin is now active and ready to chat</li>
              <li>You can start conversations with other twins</li>
              <li>Your twin will learn and improve over time</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

