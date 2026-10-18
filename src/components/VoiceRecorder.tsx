'use client';

import React, { useState, useRef } from 'react';
import { Mic, Square, Upload, Play, Pause, Loader2, Sparkles, Check, AlertCircle } from 'lucide-react';
import { VoiceNote } from '@/lib/types';

interface VoiceRecorderProps {
  onNoteCreated: (note: VoiceNote) => void;
}

export function VoiceRecorder({ onNoteCreated }: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [languageHint, setLanguageHint] = useState<string>('auto');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioPreviewRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      const chunks: BlobPart[] = [];
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      setStatusMessage(null);

      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Microphone error:', err);
      alert('Could not access microphone. Please check browser permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 32 * 1024 * 1024) {
      alert('File exceeds 32 MB limit.');
      return;
    }

    setAudioBlob(file);
    const url = URL.createObjectURL(file);
    setAudioUrl(url);
    setStatusMessage(`Selected: ${file.name} (${(file.size / 1024 / 1024).toFixed(1)} MB)`);
  };

  const handleTranscribe = async () => {
    if (!audioBlob) return;
    setIsTranscribing(true);
    setStatusMessage('Transcribing with IFM Jais-ASR model...');

    try {
      const formData = new FormData();
      formData.append('file', audioBlob, 'recording.webm');
      if (languageHint !== 'auto') {
        formData.append('language', languageHint);
      }

      const res = await fetch('/api/transcribe', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Transcription failed');
      }

      // Add to store via /api/notes
      const title = data.detected_language === 'ar' ? 'ملاحظة صوتية مسجلة' : 'Recorded Voice Note';
      const noteRes = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          detected_language: data.detected_language,
          duration_seconds: data.duration_seconds || recordingTime || 15,
          text: data.text,
          segments: data.segments && data.segments.length > 0 ? data.segments : [
            { id: 'seg_1', start: 0, end: data.duration_seconds || 10, text: data.text }
          ],
          folder: 'تسجيلات حديثة',
          tags: ['voice', data.detected_language]
        })
      });

      const noteData = await noteRes.json();
      if (noteRes.ok && noteData.note) {
        setStatusMessage('Transcribed successfully!');
        onNoteCreated(noteData.note);
        // Clear recording
        setAudioBlob(null);
        setAudioUrl(null);
        setRecordingTime(0);
      } else {
        throw new Error(noteData.error || 'Failed to save note');
      }
    } catch (err: unknown) {
      console.error(err);
      const msg = err instanceof Error ? err.message : 'Error transcribing audio';
      setStatusMessage(`Error: ${msg}`);
    } finally {
      setIsTranscribing(false);
    }
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="bg-slate-900/60 rounded-2xl border border-slate-800 p-4 backdrop-blur-md">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
          <Mic className="w-3.5 h-3.5 text-indigo-400" /> Record or Upload Note
        </h3>
        <select
          value={languageHint}
          onChange={(e) => setLanguageHint(e.target.value)}
          className="text-xs bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-slate-300 focus:outline-none focus:border-indigo-500"
        >
          <option value="auto">Auto Language</option>
          <option value="ar">Arabic (العربية)</option>
          <option value="en">English</option>
        </select>
      </div>

      {/* Recording Bar */}
      <div className="flex items-center gap-3 bg-slate-950/80 rounded-xl p-3 border border-slate-800/80 mb-3">
        {!isRecording ? (
          <button
            onClick={startRecording}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-red-600/90 hover:bg-red-500 text-white text-xs font-semibold shadow-md shadow-red-950/50 transition-all hover:scale-105 active:scale-95"
          >
            <Mic className="w-4 h-4" /> Start Mic
          </button>
        ) : (
          <button
            onClick={stopRecording}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-red-400 text-xs font-semibold border border-red-500/30 animate-pulse"
          >
            <Square className="w-4 h-4 fill-current" /> Stop ({formatTimer(recordingTime)})
          </button>
        )}

        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-xs font-medium border border-slate-700/60 transition-colors"
        >
          <Upload className="w-3.5 h-3.5" /> Upload File
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={handleFileUpload}
        />

        {audioUrl && !isRecording && (
          <div className="flex items-center gap-2 ml-auto">
            <audio ref={audioPreviewRef} src={audioUrl} onEnded={() => setIsPlaying(false)} className="hidden" />
            <button
              onClick={() => {
                if (audioPreviewRef.current) {
                  if (isPlaying) {
                    audioPreviewRef.current.pause();
                    setIsPlaying(false);
                  } else {
                    audioPreviewRef.current.play();
                    setIsPlaying(true);
                  }
                }
              }}
              className="p-1.5 rounded-lg bg-slate-800 text-slate-200 hover:text-white"
              title="Preview"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <span className="text-xs font-mono text-slate-400">Ready</span>
          </div>
        )}
      </div>

      {/* Action / Transcribe */}
      {audioBlob && (
        <div className="flex items-center justify-between pt-1">
          <span className="text-xs text-slate-400 truncate max-w-[200px]">
            {statusMessage || 'Audio ready for ASR'}
          </span>
          <button
            onClick={handleTranscribe}
            disabled={isTranscribing}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-md shadow-indigo-950/50 transition-all disabled:opacity-50"
          >
            {isTranscribing ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Transcribing with Jais...
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" /> Transcribe with Jais-ASR
              </>
            )}
          </button>
        </div>
      )}

      {statusMessage && !audioBlob && (
        <div className="text-xs text-slate-400 mt-2 flex items-center gap-1.5">
          <Check className="w-3.5 h-3.5 text-emerald-400" /> {statusMessage}
        </div>
      )}
    </div>
  );
}
