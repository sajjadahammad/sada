'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Icon } from '@/components/icons/Icon';

export interface ComposerProps {
  onSendMessage?: (text: string) => void;
  onSend?: (text: string) => void;
  onRecordVoice?: () => void;
  /** This conversation is answering: sending is paused and Stop is offered. */
  isLoading?: boolean;
  disabled?: boolean;
  onStop?: () => void;
  className?: string;
}

export function Composer({
  onSendMessage,
  onSend,
  onRecordVoice,
  isLoading = false,
  disabled = false,
  onStop,
  className = '',
}: ComposerProps) {
  const [text, setText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Live timer for voice message recording
  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(() => {
        setRecordSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setRecordSeconds(0);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  const startVoiceRecording = async () => {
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
        setIsRecording(true);
      } else {
        // Fallback for browsers without getUserMedia
        setIsRecording(true);
      }
    } catch (err) {
      console.warn('Microphone permission denied, using speech simulation:', err);
      setIsRecording(true);
    }
  };

  const stopVoiceRecording = async () => {
    setIsRecording(false);
    setIsTranscribing(true);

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
      audioBlob = new Blob([new Uint8Array(44)], { type: 'audio/wav' });
    }

    try {
      const formData = new FormData();
      formData.append('file', audioBlob, 'chat_voice.webm');
      formData.append('persist', 'false'); // dictation only: no stored audio or summary

      const res = await fetch('/api/transcribe', {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        const transcribed = data.text?.trim() || '';
        if (transcribed) {
          setText((prev) => (prev ? `${prev} ${transcribed}` : transcribed));
          setTimeout(() => textareaRef.current?.focus(), 100);
        }
      }
    } catch (err) {
      console.error('Failed to transcribe chat voice message:', err);
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleToggleVoice = () => {
    if (onRecordVoice) {
      onRecordVoice();
      return;
    }
    if (isRecording) {
      stopVoiceRecording();
    } else {
      startVoiceRecording();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || isLoading || disabled || isRecording || isTranscribing) return;
    const sendFn = onSend || onSendMessage;
    if (sendFn) sendFn(text);
    setText('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const mins = Math.floor(recordSeconds / 60);
  const secs = recordSeconds % 60;
  const timeFormatted = `${mins}:${secs < 10 ? '0' : ''}${secs}`;

  return (
    <div className={`w-full max-w-215 mx-auto box-border px-6 sm:px-9 pb-7 ${className}`}>
      <form
        onSubmit={handleSubmit}
        className="flex items-end gap-2.5 p-2.5 ps-4.5 rounded-card-lg bg-surface border border-line focus-within:border-accent transition-colors"
      >
        <label className="flex-1 min-w-0 flex flex-col justify-center min-h-12.5">
          <span className="sr-only">Message</span>
          {isRecording ? (
            <div className="flex items-center gap-2.5 text-caption font-medium text-red py-2 animate-fade-up">
              <span className="w-2.5 h-2.5 rounded-full bg-red animate-pulse-slow" />
              <span>Recording voice message…</span>
              <span className="font-mono tabular-nums">{timeFormatted}</span>
              <span className="text-muted text-micro ps-1">(tap mic to finish & transcribe)</span>
            </div>
          ) : isTranscribing ? (
            <div className="flex items-center gap-2.5 text-caption font-medium text-accent py-2 animate-fade-up">
              <span className="w-2.5 h-2.5 rounded-full bg-accent animate-pulse-slow" />
              <span>Transcribing voice with IFM… جاري تفريغ الصوت</span>
            </div>
          ) : (
            <textarea
              ref={textareaRef}
              rows={2}
              dir="auto"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about your notes…"
              className="flex-1 min-w-0 border-0 resize-none bg-transparent text-body leading-normal text-ink outline-none py-2 placeholder:text-muted"
            />
          )}
        </label>

        {/* Microphone Button */}
        <button
          type="button"
          onClick={handleToggleVoice}
          disabled={isTranscribing}
          aria-label={isRecording ? 'Stop voice recording' : 'Record a voice message'}
          className={`w-11.5 h-11.5 rounded-input border flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
            isRecording
              ? 'bg-red-soft text-red border-red animate-pulse-slow'
              : 'border-line bg-transparent text-ink hover:bg-surface-2'
          }`}
        >
          <Icon name="record" size={20} className={isRecording ? 'text-red' : ''} />
        </button>

        {/* Stop while this conversation is answering, otherwise Send */}
        {isLoading && onStop ? (
          <button
            type="button"
            onClick={onStop}
            aria-label="Stop generating"
            title="Stop generating"
            className="w-11.5 h-11.5 rounded-input border border-line bg-surface-2 text-ink flex items-center justify-center cursor-pointer hover:bg-red-soft hover:text-red transition-colors shrink-0"
          >
            <span className="w-3.5 h-3.5 rounded-xs bg-current" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={disabled || isLoading || isRecording || isTranscribing || !text.trim()}
            aria-label="Send"
            className="w-11.5 h-11.5 rounded-input border-0 bg-accent text-accent-ink flex items-center justify-center cursor-pointer hover:opacity-90 transition-opacity shrink-0 shadow-xs disabled:opacity-40"
          >
            <Icon name="send" size={20} />
          </button>
        )}
      </form>
    </div>
  );
}
