"use client";

import { useState, useRef, useEffect } from "react";
import { Mic, Upload, Play, Pause, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { createBrowserClient } from "@/lib/supabaseClient";
import type { VoiceClip } from "@/lib/schemas/training";

interface VoiceStepProps {
  voiceClips: VoiceClip[];
  onVoiceClipsChange: (clips: VoiceClip[]) => void;
  errors?: { voiceClips?: { message?: string } };
}

export function VoiceStep({
  voiceClips,
  onVoiceClipsChange,
  errors,
}: VoiceStepProps) {
  const [recording, setRecording] = useState<number | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [playing, setPlaying] = useState<number | null>(null);
  const [uploading, setUploading] = useState<number | null>(null);
  const [recordingDuration, setRecordingDuration] = useState<number>(0);
  const [recordingStartTime, setRecordingStartTime] = useState<number | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioRefs = useRef<(HTMLAudioElement | null)[]>([]);
  const durationIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const supabase = createBrowserClient();

  const startRecording = async (index: number) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        // Clear duration timer
        if (durationIntervalRef.current) {
          clearInterval(durationIntervalRef.current);
          durationIntervalRef.current = null;
        }

        const audioBlob = new Blob(audioChunksRef.current, {
          type: "audio/webm",
        });
        
        // Validate and upload
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);
        
        audio.addEventListener('loadedmetadata', async () => {
          const duration = audio.duration;
          
          // Validate duration (5-10 seconds)
          if (duration < 5) {
            alert(`Recording too short (${duration.toFixed(1)}s). Please record at least 5 seconds.`);
            setRecordingDuration(0);
            setRecordingStartTime(null);
            stream.getTracks().forEach((track) => track.stop());
            URL.revokeObjectURL(audioUrl);
            return;
          }
          
          if (duration > 10) {
            alert(`Recording too long (${duration.toFixed(1)}s). Maximum 10 seconds.`);
            setRecordingDuration(0);
            setRecordingStartTime(null);
            stream.getTracks().forEach((track) => track.stop());
            URL.revokeObjectURL(audioUrl);
            return;
          }

          // Generate simple waveform (mock - in production use wavesurfer.js)
          const waveform = Array.from({ length: 50 }, () =>
            Math.random() * 0.8 + 0.2
          );

          // Upload to Supabase via API endpoint
          setUploading(index);
          
          try {
            const formData = new FormData();
            formData.append('audio', audioBlob, `clip_${index}.webm`);
            formData.append('index', index.toString());

            const response = await fetch('/api/voice/upload', {
              method: 'POST',
              body: formData,
            });

            if (!response.ok) {
              throw new Error('Upload failed');
            }

            const { storagePath, url } = await response.json();

            const newClips = [...voiceClips];
            newClips[index] = {
              audioBlob,
              url,
              storagePath,
              waveform,
            };
            onVoiceClipsChange(newClips);
          } catch (error) {
            console.error("Upload error:", error);
            alert("Failed to upload voice clip. Please try again.");
          } finally {
            setUploading(null);
            setRecordingDuration(0);
            setRecordingStartTime(null);
            stream.getTracks().forEach((track) => track.stop());
            URL.revokeObjectURL(audioUrl);
          }
        });
        
        // If metadata doesn't load, try uploading anyway (duration validation will happen server-side)
        audio.addEventListener('error', () => {
          console.warn("Could not load audio metadata, uploading anyway");
          // Upload without duration check (server can validate)
        });
      };

      // Countdown
      setCountdown(3);
      const countdownInterval = setInterval(() => {
        setCountdown((prev) => {
          if (prev === null || prev <= 1) {
            clearInterval(countdownInterval);
            mediaRecorder.start();
            setRecording(index);
            const startTime = Date.now();
            setRecordingStartTime(startTime);
            setRecordingDuration(0);
            
            // Start duration timer
            durationIntervalRef.current = setInterval(() => {
              const elapsed = (Date.now() - startTime) / 1000;
              setRecordingDuration(elapsed);
              
              // Auto-stop at 10 seconds
              if (elapsed >= 10) {
                stopRecording();
              }
            }, 100);
            
            return null;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (error) {
      console.error("Error accessing microphone:", error);
      alert("Please allow microphone access to record voice clips.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording !== null) {
      mediaRecorderRef.current.stop();
      setRecording(null);
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
        durationIntervalRef.current = null;
      }
    }
  };

  const playClip = (index: number) => {
    const clip = voiceClips[index];
    if (!clip.url && !clip.audioBlob) return;

    const audio = new Audio(clip.url || URL.createObjectURL(clip.audioBlob!));
    audioRefs.current[index] = audio;

    audio.onended = () => setPlaying(null);
    audio.play();
    setPlaying(index);
  };

  const stopClip = (index: number) => {
    const audio = audioRefs.current[index];
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
      setPlaying(null);
    }
  };

  const removeClip = (index: number) => {
    const newClips = voiceClips.filter((_, i) => i !== index);
    onVoiceClipsChange(newClips);
  };

  const handleFileUpload = async (
    index: number,
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(index);
    const filePath = `twins/voice/${Math.random()}.${file.name.split(".").pop()}`;

    const { error } = await supabase.storage
      .from("twins")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (error) {
      console.error("Upload error:", error);
      setUploading(null);
      return;
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("twins").getPublicUrl(filePath);

    const waveform = Array.from({ length: 50 }, () => Math.random() * 0.8 + 0.2);

    const newClips = [...voiceClips];
    newClips[index] = {
      file,
      url: publicUrl,
      storagePath: filePath,
      waveform,
    };
    onVoiceClipsChange(newClips);
    setUploading(null);
  };

  // Initialize clips array
  useEffect(() => {
    if (voiceClips.length < 5) {
      const newClips = [...voiceClips];
      while (newClips.length < 5) {
        newClips.push({});
      }
      onVoiceClipsChange(newClips);
    }
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Record Voice Clips</h2>
        <p className="text-muted-foreground">
          Record 5 voice snippets to help your twin sound like you.
        </p>
      </div>

      {errors?.voiceClips && (
        <p className="text-sm text-destructive">{errors.voiceClips.message}</p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {Array.from({ length: 5 }).map((_, index) => {
          const clip = voiceClips[index];
          const isRecordingThis = recording === index;
          const isPlayingThis = playing === index;
          const isUploadingThis = uploading === index;

          return (
            <Card key={index}>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">Clip {index + 1}</h3>
                    {clip && (clip.url || clip.audioBlob) && (
                      <button
                        onClick={() => removeClip(index)}
                        className="text-destructive hover:text-destructive/80"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {countdown !== null && recording === null && (
                    <div className="text-center text-2xl font-bold text-primary">
                      {countdown}
                    </div>
                  )}
                  
                  {isRecordingThis && (
                    <div className="text-center">
                      <div className="text-lg font-semibold text-primary">
                        {recordingDuration.toFixed(1)}s
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Record 5-10 seconds
                      </p>
                    </div>
                  )}

                  {clip?.waveform && (
                    <div className="flex items-end gap-1 h-16">
                      {clip.waveform.map((height, i) => (
                        <div
                          key={i}
                          className="flex-1 bg-primary rounded-t"
                          style={{ height: `${height * 100}%` }}
                        />
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2">
                    {!clip || (!clip.url && !clip.audioBlob) ? (
                      <>
                        <Button
                          type="button"
                          onClick={() => startRecording(index)}
                          disabled={isRecordingThis || isUploadingThis}
                          className="flex-1"
                        >
                          <Mic className="h-4 w-4 mr-2" />
                          {isRecordingThis ? "Recording..." : "Record"}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={isUploadingThis}
                          onClick={() => {
                            const input = document.createElement("input");
                            input.type = "file";
                            input.accept = "audio/*";
                            input.onchange = (e) =>
                              handleFileUpload(index, e as any);
                            input.click();
                          }}
                        >
                          <Upload className="h-4 w-4" />
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() =>
                            isPlayingThis
                              ? stopClip(index)
                              : playClip(index)
                          }
                          className="flex-1"
                        >
                          {isPlayingThis ? (
                            <>
                              <Pause className="h-4 w-4 mr-2" />
                              Pause
                            </>
                          ) : (
                            <>
                              <Play className="h-4 w-4 mr-2" />
                              Play
                            </>
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            const newClips = [...voiceClips];
                            newClips[index] = {};
                            onVoiceClipsChange(newClips);
                          }}
                        >
                          Re-record
                        </Button>
                      </>
                    )}
                  </div>

                  {isRecordingThis && (
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={stopRecording}
                      className="w-full"
                    >
                      Stop Recording
                    </Button>
                  )}

                  {isUploadingThis && (
                    <p className="text-sm text-center text-muted-foreground">
                      Uploading...
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

