"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { PhotosStep } from "./PhotosStep";
import { VoiceStep } from "./VoiceStep";
import { QAStep } from "./QAStep";
import { ReviewStep } from "./ReviewStep";
import { CompleteStep } from "./CompleteStep";
import {
  photosStepSchema,
  voiceStepSchema,
  qaStepSchema,
  reviewStepSchema,
  type TrainingFormData,
  type PhotoUpload,
  type VoiceClip,
} from "@/lib/schemas/training";
import { ChevronLeft, ChevronRight } from "lucide-react";

const STEPS = [
  { id: 1, name: "Photos", component: "photos" },
  { id: 2, name: "Voice", component: "voice" },
  { id: 3, name: "Q&A", component: "qa" },
  { id: 4, name: "Review", component: "review" },
  { id: 5, name: "Complete", component: "complete" },
];

export function TrainingWizard() {
  const [currentStep, setCurrentStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submitProgress, setSubmitProgress] = useState(0);
  const [twinId, setTwinId] = useState<string | null>(null);

  const form = useForm<TrainingFormData>({
    resolver: zodResolver(
      photosStepSchema
        .merge(voiceStepSchema)
        .merge(qaStepSchema)
        .merge(reviewStepSchema)
    ),
    mode: "onChange",
    defaultValues: {
      photos: [],
      voiceClips: [],
      answers: {},
      is18Plus: false,
      summary: "",
    },
  });

  const { watch, setValue, formState, trigger } = form;
  const photos = watch("photos");
  const voiceClips = watch("voiceClips");
  const answers = watch("answers");
  const is18Plus = watch("is18Plus");
  const summary = watch("summary");

  const validateCurrentStep = async () => {
    let isValid = false;
    switch (currentStep) {
      case 1:
        isValid = await trigger("photos");
        break;
      case 2:
        isValid = await trigger("voiceClips");
        break;
      case 3:
        isValid = await trigger(["answers", "is18Plus"]);
        break;
      case 4:
        isValid = await trigger("summary");
        break;
      default:
        isValid = true;
    }
    return isValid;
  };

  const handleNext = async () => {
    const isValid = await validateCurrentStep();
    if (isValid && currentStep < STEPS.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    const isValid = await validateCurrentStep();
    if (!isValid) return;

    setSubmitting(true);
    setSubmitProgress(0);

    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setSubmitProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      const response = await fetch("/api/training/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          photos: photos.map((p) => ({
            storagePath: p.storagePath,
          })),
          voiceClips: voiceClips.map((v) => ({
            storagePath: v.storagePath,
            url: v.url,
          })),
          answers,
          is18Plus,
          summary,
        }),
      });

      clearInterval(progressInterval);
      setSubmitProgress(100);

      if (!response.ok) {
        throw new Error("Failed to submit training data");
      }

      const data = await response.json();
      setTwinId(data.twinId);
      setCurrentStep(5);
    } catch (error) {
      console.error("Error submitting training:", error);
      alert("Failed to submit training data. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const renderStep = () => {
    if (currentStep === 5) {
      return <CompleteStep progress={submitProgress} />;
    }

    switch (currentStep) {
      case 1:
        return (
          <PhotosStep
            photos={photos}
            onPhotosChange={(newPhotos) => setValue("photos", newPhotos)}
            errors={formState.errors.photos}
          />
        );
      case 2:
        return (
          <VoiceStep
            voiceClips={voiceClips}
            onVoiceClipsChange={(newClips) =>
              setValue("voiceClips", newClips)
            }
            errors={formState.errors.voiceClips}
          />
        );
      case 3:
        return (
          <QAStep
            answers={answers}
            is18Plus={is18Plus}
            onAnswersChange={(newAnswers) => setValue("answers", newAnswers)}
            on18PlusChange={(value) => setValue("is18Plus", value)}
            errors={formState.errors.answers}
          />
        );
      case 4:
        return (
          <ReviewStep
            summary={summary}
            onSummaryChange={(newSummary) => setValue("summary", newSummary)}
            answers={answers}
            errors={formState.errors.summary}
          />
        );
      default:
        return null;
    }
  };

  const progress = (currentStep / STEPS.length) * 100;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-4xl font-bold mb-2">Train Your Digital Twin</h1>
        <p className="text-muted-foreground">
          Follow these steps to create your personalized digital twin
        </p>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">
                Step {currentStep} of {STEPS.length}
              </span>
              <span className="text-sm text-muted-foreground">
                {Math.round(progress)}% Complete
              </span>
            </div>
            <Progress value={progress} />
            <div className="flex justify-between text-sm">
              {STEPS.map((step) => (
                <div
                  key={step.id}
                  className={`flex-1 text-center ${
                    step.id <= currentStep
                      ? "text-primary font-medium"
                      : "text-muted-foreground"
                  }`}
                >
                  {step.name}
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">{renderStep()}</CardContent>
      </Card>

      {currentStep < 5 && (
        <div className="flex justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={handleBack}
            disabled={currentStep === 1}
          >
            <ChevronLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          {currentStep === 4 ? (
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? "Submitting..." : "Complete Training"}
            </Button>
          ) : (
            <Button type="button" onClick={handleNext}>
              Next
              <ChevronRight className="h-4 w-4 ml-2" />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

