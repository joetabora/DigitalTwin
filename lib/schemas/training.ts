import { z } from "zod";

// Photo upload schema
export const photoSchema = z.object({
  file: z.instanceof(File),
  preview: z.string(),
  storagePath: z.string().optional(),
});

export const photosStepSchema = z.object({
  photos: z
    .array(photoSchema)
    .min(8, "Please upload at least 8 photos")
    .max(20, "Maximum 20 photos allowed"),
});

// Voice clip schema
export const voiceClipSchema = z.object({
  audioBlob: z.instanceof(Blob).optional(),
  file: z.instanceof(File).optional(),
  url: z.string().optional(),
  storagePath: z.string().optional(),
  waveform: z.array(z.number()).optional(),
});

export const voiceStepSchema = z.object({
  voiceClips: z
    .array(voiceClipSchema)
    .length(5, "Please record or upload exactly 5 voice clips"),
});

// Question answer schema
export const questionAnswerSchema = z.object({
  q_key: z.string(),
  answer: z.union([z.string(), z.array(z.string())]),
  isSpicy: z.boolean().default(false),
});

export const qaStepSchema = z.object({
  answers: z.record(z.string(), questionAnswerSchema),
  is18Plus: z.boolean().default(false),
});

// Review step schema
export const reviewStepSchema = z.object({
  summary: z.string().min(50, "Summary must be at least 50 characters"),
});

// Complete step - combines all previous steps
export const trainingFormSchema = z.object({
  photos: photosStepSchema.shape.photos,
  voiceClips: voiceStepSchema.shape.voiceClips,
  answers: qaStepSchema.shape.answers,
  is18Plus: z.boolean(),
  summary: reviewStepSchema.shape.summary,
});

export type PhotoUpload = z.infer<typeof photoSchema>;
export type PhotosStepData = z.infer<typeof photosStepSchema>;
export type VoiceClip = z.infer<typeof voiceClipSchema>;
export type VoiceStepData = z.infer<typeof voiceStepSchema>;
export type QuestionAnswer = z.infer<typeof questionAnswerSchema>;
export type QAStepData = z.infer<typeof qaStepSchema>;
export type ReviewStepData = z.infer<typeof reviewStepSchema>;
export type TrainingFormData = z.infer<typeof trainingFormSchema>;

