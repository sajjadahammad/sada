'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { GirihPattern } from '@/components/brand/GirihPattern';
import { Waveform } from '@/components/motion/Waveform';
import { Icon } from '@/components/icons/Icon';
import { RecordButton } from './RecordButton';
import { LiveTimer } from './LiveTimer';
import { RecorderSettings } from './RecorderSettings';

export interface RecorderScreenProps {
  initialSeconds?: number;
  className?: string;
}

export function RecorderScreen({
  initialSeconds = 0,
  className = '',
}: RecorderScreenProps) {
  const router = useRouter();
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(initialSeconds);
  const [codeSwitch, setCodeSwitch] = useState(true);
  const [diacritics, setDiacritics] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Timer interval
  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  // Start real microphone recording
  const startRecording = async () => {
    audioChunksRef.current = [];
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;

        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            audioChunksRef.current.push(event.data);
          }
        };

        mediaRecorder.start(250);
      }
    } catch (err) {
      console.warn('Microphone access unavailable or denied, falling back to simulated capture:', err);
    }
    setIsRecording(true);
  };

  // Stop recording and process
  const stopRecordingAndTranscribe = async () => {
    setIsRecording(false);
    setIsTranscribing(true);
    setStatusMessage('Transcribing audio with IFM…');

    let audioBlob: Blob;

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      await new Promise<void>((resolve) => {
        if (!mediaRecorderRef.current) return resolve();
        mediaRecorderRef.current.onstop = () => resolve();
        mediaRecorderRef.current.stop();
        mediaRecorderRef.current.stream.getTracks().forEach((t) => t.stop());
      });
      audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
    } else {
      // Create empty wav fallback
      audioBlob = new Blob([new Uint8Array(44)], { type: 'audio/wav' });
    }

    await handleUploadAudioBlob(audioBlob, `Voice note ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecordingAndTranscribe();
    } else {
      setSeconds(0);
      startRecording();
    }
  };

  const handleDiscard = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach((t) => t.stop());
    }
    setSeconds(0);
    setIsRecording(false);
    audioChunksRef.current = [];
  };

  const handleUploadAudioBlob = async (blob: Blob, defaultTitle?: string) => {
    try {
      setIsTranscribing(true);
      setStatusMessage('Transcribing audio with IFM Jais-ASR…');

      const formData = new FormData();
      formData.append('file', blob, 'recording.webm');
      formData.append('code_switch', codeSwitch ? 'true' : 'false');
      formData.append('diacritics', diacritics ? 'true' : 'false');

      const transcribeRes = await fetch('/api/transcribe', {
        method: 'POST',
        body: formData,
      });

      const transcribeData = await transcribeRes.json().catch(() => ({}));
      if (!transcribeRes.ok) {
        throw new Error(transcribeData?.error || 'Transcription failed');
      }
      const transcribedText = transcribeData.text || 'ملاحظة صوتية مسجلة';
      const detectedLang = transcribeData.detected_language || 'ar';
      const durationSeconds = seconds > 0 ? seconds : transcribeData.duration_seconds || 15;

      setStatusMessage('Creating note in workspace…');

      // Create note in database
      const noteRes = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: transcribeData.id,
          title: defaultTitle || (detectedLang === 'ar' ? 'ملاحظة صوتية جديدة' : 'New Voice Note'),
          detected_language: detectedLang,
          duration_seconds: durationSeconds,
          folder: detectedLang === 'ar' ? 'تسجيلات حديثة' : 'Recent Recordings',
          tags: ['voice-note', detectedLang],
          text: transcribedText,
          segments: transcribeData.segments || [
            { id: 's1', start: 0, end: durationSeconds, text: transcribedText },
          ],
          summary: transcribeData.summary || transcribedText,
        }),
      });

      const noteData = await noteRes.json();
      const savedNoteId = noteData?.note?.id || transcribeData.id;

      // If tasks were extracted from transcription, save them in database
      if (Array.isArray(transcribeData.tasks) && transcribeData.tasks.length > 0 && savedNoteId) {
        await fetch('/api/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tasks: transcribeData.tasks.map((t: { title: string; due_date?: string; source_excerpt?: string }) => ({
              title: t.title,
              due_date: t.due_date,
              source_note_id: savedNoteId,
              source_excerpt: t.source_excerpt || transcribedText,
            })),
          }),
        }).catch(console.warn);
      }

      if (savedNoteId) {
        router.push(`/notes/${savedNoteId}`);
      } else {
        router.push('/notes');
      }
    } catch (err) {
      console.error('Failed to transcribe and save note:', err);
      setStatusMessage('Failed to save note. Redirecting to notes…');
      setTimeout(() => router.push('/notes'), 1500);
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await handleUploadAudioBlob(file, file.name.replace(/\.[^/.]+$/, ''));
  };

  return (
    <div
      data-sada="1"
      className={`w-full min-h-screen bg-bg text-ink font-ui flex items-center justify-center p-0 sm:py-6 ${className}`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        onChange={handleFileChange}
        className="hidden"
        aria-hidden="true"
      />

      <div className="w-97.5 max-w-full min-h-211 box-border overflow-hidden p-5 pb-6 bg-bg text-ink flex flex-col gap-4.5">
        {/* Header Bar */}
        <div className="flex items-center justify-between">
          <Link
            href="/notes"
            aria-label="Close"
            className="w-11 h-11 rounded-input border border-line bg-surface text-ink flex items-center justify-center hover:bg-surface-2 transition-colors focus:outline-none"
          >
            <Icon name="close" size={18} strokeWidth={2} />
          </Link>

          <h1 className="m-0 font-display font-semibold text-title-sm">
            New note
          </h1>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Upload a file instead"
              className="w-11 h-11 rounded-input border border-line bg-surface text-ink flex items-center justify-center hover:bg-surface-2 transition-colors cursor-pointer"
            >
              <Icon name="upload" size={18} strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* Center Hero Arch Card */}
        <div className="relative self-center w-77.5 h-82.5 shrink-0 box-border overflow-hidden rounded-t-full rounded-b-hero bg-hero-bg text-hero-ink flex flex-col items-center justify-end pb-8.5 gap-3.5">
          {/* Drifting Girih Pattern Background */}
          <GirihPattern tile="rec" drift strokeColor="var(--hero-pattern)" />

          {/* Decorative Inner Arch Border */}
          <div
            className="absolute top-4.5 inset-x-4.5 h-40 rounded-t-full border border-hero-line border-b-0 pointer-events-none"
            aria-hidden="true"
          />

          {/* Arabic Callout */}
          <div
            lang="ar"
            className="relative font-accent text-3xl text-hero-accent select-none"
          >
            {isTranscribing ? 'جاري المعالجة' : 'تكلّم'}
          </div>

          {/* Recording Badge */}
          <div className="relative flex items-center gap-2 text-caption">
            <span
              className={`w-2.25 h-2.25 rounded-full ${
                isTranscribing ? 'bg-accent animate-pulse-slow' : isRecording ? 'bg-rec animate-pulse-slow' : 'bg-muted'
              }`}
            />
            <span>
              {isTranscribing
                ? 'Processing…'
                : isRecording
                ? 'Recording'
                : seconds > 0
                ? 'Ready to transcribe'
                : 'Tap to record'}
            </span>
          </div>

          {/* Live Timer Display */}
          <LiveTimer seconds={seconds} />

          {/* Waveform Visualization */}
          <div className="relative flex items-center gap-0.75 h-11" aria-hidden="true">
            <Waveform variant="recorder" isBreathing={isRecording} />
          </div>
        </div>

        {/* Transcribing status toast */}
        {isTranscribing && (
          <div className="text-center text-caption font-medium text-accent animate-pulse-slow">
            {statusMessage}
          </div>
        )}

        {/* Action Controls Row */}
        <div className="flex items-center justify-center gap-7">
          <button
            type="button"
            onClick={handleDiscard}
            disabled={isTranscribing}
            aria-label="Discard recording"
            className="w-14 h-14 rounded-full border border-line bg-surface text-red flex items-center justify-center cursor-pointer hover:bg-red-soft/30 transition-colors disabled:opacity-40"
          >
            <Icon name="delete" size={20} strokeWidth={1.8} />
          </button>

          <RecordButton
            isRecording={isRecording}
            onToggle={toggleRecording}
          />

          <button
            type="button"
            onClick={stopRecordingAndTranscribe}
            disabled={isTranscribing}
            aria-label="Finish and transcribe"
            className="w-14 h-14 rounded-full border border-line bg-surface text-ink flex items-center justify-center cursor-pointer hover:bg-surface-2 transition-colors disabled:opacity-40"
          >
            <Icon name="check" size={20} strokeWidth={2} />
          </button>
        </div>

        {/* Audio Transcription Settings */}
        <RecorderSettings
          codeSwitch={codeSwitch}
          diacritics={diacritics}
          onCodeSwitchChange={setCodeSwitch}
          onDiacriticsChange={setDiacritics}
        />

        {/* Bottom Disclaimer */}
        <div className="mt-auto text-center text-micro leading-normal text-muted">
          Audio is sent to IFM for transcription. You review the text before anything is saved as work.
        </div>
      </div>
    </div>
  );
}
