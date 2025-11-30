"use client";

import { useState, useEffect } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import questionsData from "@/lib/questions.json";

interface Question {
  key: string;
  question: string;
  type: "text" | "multiselect";
  options?: string[];
  spicy: boolean;
}

interface QAStepProps {
  answers: Record<string, { q_key: string; answer: string | string[]; isSpicy: boolean }>;
  is18Plus: boolean;
  onAnswersChange: (answers: Record<string, { q_key: string; answer: string | string[]; isSpicy: boolean }>) => void;
  on18PlusChange: (value: boolean) => void;
  errors?: Record<string, { message?: string }>;
}

export function QAStep({
  answers,
  is18Plus,
  onAnswersChange,
  on18PlusChange,
  errors,
}: QAStepProps) {
  const [questions] = useState<Question[]>(questionsData as Question[]);
  const [showSpicy, setShowSpicy] = useState(false);

  const regularQuestions = questions.filter((q) => !q.spicy);
  const spicyQuestions = questions.filter((q) => q.spicy);

  const handleAnswerChange = (
    qKey: string,
    value: string | string[],
    isSpicy: boolean
  ) => {
    onAnswersChange({
      ...answers,
      [qKey]: {
        q_key: qKey,
        answer: value,
        isSpicy,
      },
    });
  };

  const handleMultiSelectChange = (qKey: string, option: string) => {
    const current = answers[qKey]?.answer as string[] | undefined;
    const newValue = current?.includes(option)
      ? current.filter((v) => v !== option)
      : [...(current || []), option];
    handleAnswerChange(qKey, newValue, false);
  };

  const renderQuestion = (question: Question) => {
    const answer = answers[question.key];
    const isSpicy = question.spicy;

    if (isSpicy && (!is18Plus || !showSpicy)) {
      return null;
    }

    return (
      <Card key={question.key} className={isSpicy ? "border-orange-500" : ""}>
        <CardHeader>
          <CardTitle className="text-lg">
            {question.question}
            {isSpicy && (
              <span className="ml-2 text-sm text-orange-500">(18+)</span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {question.type === "text" ? (
            <Textarea
              value={(answer?.answer as string) || ""}
              onChange={(e) =>
                handleAnswerChange(question.key, e.target.value, isSpicy)
              }
              placeholder="Your answer..."
              rows={3}
            />
          ) : (
            <div className="space-y-2">
              {question.options?.map((option) => {
                const selected = (answer?.answer as string[])?.includes(option);
                return (
                  <label
                    key={option}
                    className="flex items-center space-x-2 cursor-pointer p-2 rounded hover:bg-accent"
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() =>
                        handleMultiSelectChange(question.key, option)
                      }
                      className="rounded"
                    />
                    <span>{option}</span>
                  </label>
                );
              })}
            </div>
          )}
          {errors?.[question.key] && (
            <p className="text-sm text-destructive mt-1">
              {errors[question.key].message}
            </p>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Personality Questions</h2>
        <p className="text-muted-foreground">
          Answer these questions to help your twin understand your personality
          and preferences.
        </p>
      </div>

      <Card className="bg-orange-50 dark:bg-orange-950 border-orange-500">
        <CardContent className="p-4">
          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              checked={is18Plus}
              onChange={(e) => {
                on18PlusChange(e.target.checked);
                if (!e.target.checked) {
                  setShowSpicy(false);
                }
              }}
              className="rounded"
            />
            <span className="font-medium">
              I am 18 years or older and want to answer spicy questions
            </span>
          </label>
        </CardContent>
      </Card>

      {is18Plus && !showSpicy && (
        <Button
          type="button"
          variant="outline"
          onClick={() => setShowSpicy(true)}
          className="w-full"
        >
          Show Spicy Questions (5)
        </Button>
      )}

      <div className="space-y-4">
        <div>
          <h3 className="text-xl font-semibold mb-4">
            General Questions ({regularQuestions.length})
          </h3>
          <div className="space-y-4">
            {regularQuestions.map((q) => renderQuestion(q))}
          </div>
        </div>

        {is18Plus && showSpicy && (
          <div>
            <h3 className="text-xl font-semibold mb-4 text-orange-500">
              Spicy Questions ({spicyQuestions.length})
            </h3>
            <div className="space-y-4">
              {spicyQuestions.map((q) => renderQuestion(q))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

