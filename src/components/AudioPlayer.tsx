'use client';

import React, { useState, useEffect } from 'react';
import { VoiceNote, TranscriptSegment } from '@/lib/types';
import { Play, Pause, RotateCcw, Volume2, Clock, Globe2 } from 'lucide-react';

interface AudioPlayerProps {
  note: VoiceNote;
  onSegmentClick?: (segment: TranscriptSegment) => void;
}

export function AudioPlayer({ note, onSegmentClick }: AudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [activeSegmentId, setActiveSegmentId] = useState<string | null>(null);

  // Simulated audio playback progress when playing
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isPlaying) {
      timer = setInterval(() => {
        setCurrentTime(prev => {
          if (prev >= note.duration_seconds) {
            setIsPlaying(false);
            return 0;
          }
          return Number((prev + 0.5).toFixed(1));
        });
      }, 500);
    }
    return () => clearInterval(timer);
  }, [isPlaying, note.duration_seconds]);

  // Update active segment based on current simulated playback time
  useEffect(() => {
    if (!note.segments || note.segments.length === 0) return;
    const currentSeg = note.segments.find(s => currentTime >= s.start && currentTime <= s.end);
    if (currentSeg) {
      setActiveSegmentId(currentSeg.id);
    }
  }, [currentTime, note.segments]);

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
  };

  const handleSeek = (time: number) => {
    setCurrentTime(time);
    setIsPlaying(true);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const isArabic = note.detected_language === 'ar';

  return (
    <div className="flex flex-col h-full bg-slate-900/60 rounded-2xl border border-slate-800 p-5 backdrop-blur-md">
      {/* Header Info */}
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
              isArabic ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
            }`}>
              {isArabic ? 'العربية (AR)' : 'English (EN)'}
            </span>
            <span className="text-xs text-slate-400 flex items-center gap-1 font-mono">
              <Clock className="w-3 h-3" /> {formatTime(note.duration_seconds)}
            </span>
            <span className="text-xs text-slate-500">ID: {note.id}</span>
          </div>
          <h2 className={`text-lg font-bold text-slate-100 ${isArabic ? 'font-arabic text-right' : ''}`}>
            {note.title}
          </h2>
        </div>
      </div>

      {/* Audio Waveform & Player Controls */}
      <div className="bg-slate-950/70 rounded-xl p-4 border border-slate-800/80 mb-5 shadow-inner">
        <div className="flex items-center gap-3 mb-3">
          <button
            onClick={togglePlay}
            className="w-11 h-11 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center shadow-lg shadow-indigo-600/30 transition-all hover:scale-105 active:scale-95"
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
          </button>

          <button
            onClick={() => { setCurrentTime(0); setIsPlaying(false); }}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
            title="Reset"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Soundwave Animation Bars */}
          <div className="flex-1 flex items-center gap-1.5 h-10 px-3 bg-slate-900/80 rounded-lg border border-slate-800/60 overflow-hidden">
            {Array.from({ length: 28 }).map((_, i) => {
              const active = (i / 28) * note.duration_seconds <= currentTime;
              return (
                <div
                  key={i}
                  style={{
                    height: isPlaying ? `${Math.max(15, Math.sin(i * 0.8 + currentTime * 2) * 50 + 50)}%` : `${(i % 5) * 15 + 20}%`
                  }}
                  className={`w-1 rounded-full transition-all duration-150 ${
                    active ? 'bg-indigo-400' : 'bg-slate-700'
                  }`}
                />
              );
            })}
          </div>

          <div className="text-xs font-mono text-slate-300 min-w-[70px] text-right">
            {formatTime(currentTime)} / {formatTime(note.duration_seconds)}
          </div>
        </div>

        {/* Progress Slider */}
        <input
          type="range"
          min="0"
          max={note.duration_seconds}
          step="0.1"
          value={currentTime}
          onChange={(e) => handleSeek(parseFloat(e.target.value))}
          className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
        />
      </div>

      {/* Timed Segments List */}
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <Globe2 className="w-3.5 h-3.5 text-indigo-400" /> Timed Segments (Click to Seek)
        </h3>
        <span className="text-xs text-slate-500 font-mono">{note.segments.length} segments</span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 pr-1">
        {note.segments.map((seg) => {
          const isActive = activeSegmentId === seg.id;
          return (
            <div
              key={seg.id}
              onClick={() => {
                handleSeek(seg.start);
                if (onSegmentClick) onSegmentClick(seg);
              }}
              className={`p-3 rounded-xl border text-sm transition-all cursor-pointer ${
                isActive
                  ? 'bg-indigo-950/40 border-indigo-500/50 shadow-md shadow-indigo-950/30'
                  : 'bg-slate-950/40 border-slate-800/60 hover:bg-slate-800/40 hover:border-slate-700'
              } ${isArabic ? 'font-arabic text-right' : 'text-left'}`}
            >
              <div className={`flex items-center gap-2 mb-1 ${isArabic ? 'flex-row-reverse' : 'flex-row'}`}>
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-indigo-300">
                  {formatTime(seg.start)} - {formatTime(seg.end)}
                </span>
                {isActive && (
                  <span className="inline-block w-2 h-2 rounded-full bg-indigo-400 animate-ping" />
                )}
              </div>
              <p className={`text-slate-200 leading-relaxed ${isActive ? 'text-white font-medium' : ''}`}>
                {seg.text}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
