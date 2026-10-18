'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { getWaveformBarHeights } from '@/mocks/segments';
import { formatTime } from '@/lib/format-time';

export interface AudioPlayerProps {
  totalSeconds?: number;
  initialSeconds?: number;
  seekTime?: number | null;
  audioUrl?: string;
  onTimeUpdate?: (seconds: number) => void;
  onSeek?: (seconds: number) => void;
  className?: string;
}

export function AudioPlayer({
  totalSeconds = 272,
  initialSeconds = 0,
  seekTime,
  audioUrl,
  onTimeUpdate,
  onSeek,
  className = '',
}: AudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSeconds, setCurrentSeconds] = useState(initialSeconds);
  const [speed, setSpeed] = useState<'1×' | '1.25×' | '1.5×' | '2×'>('1×');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const onTimeUpdateRef = useRef(onTimeUpdate);

  useEffect(() => {
    onTimeUpdateRef.current = onTimeUpdate;
  }, [onTimeUpdate]);

  const barHeights = useMemo(() => getWaveformBarHeights(), []);
  const playedIndex = Math.min(72, Math.round((currentSeconds / (totalSeconds || 1)) * 72));

  const speedMultiplier = {
    '1×': 1,
    '1.25×': 1.25,
    '1.5×': 1.5,
    '2×': 2,
  }[speed];

  // Sync seekTime from external component
  useEffect(() => {
    if (typeof seekTime === 'number' && Number.isFinite(seekTime)) {
      setCurrentSeconds(seekTime);
      if (audioRef.current) {
        try {
          audioRef.current.currentTime = seekTime;
        } catch {
          // ignore seek bounds
        }
      }
    }
  }, [seekTime]);

  // Sync playback speed
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speedMultiplier;
    }
  }, [speedMultiplier]);

  // Fallback timer ticker if audioUrl is absent
  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (isPlaying && !audioUrl) {
      timer = setInterval(() => {
        setCurrentSeconds((prev) => {
          if (prev >= totalSeconds) {
            setIsPlaying(false);
            return 0;
          }
          return prev + 1;
        });
      }, 1000 / speedMultiplier);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isPlaying, audioUrl, totalSeconds, speedMultiplier]);

  // Notify parent safely in an effect rather than during render
  useEffect(() => {
    onTimeUpdateRef.current?.(currentSeconds);
  }, [currentSeconds]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (audio && audioUrl) {
      if (isPlaying) {
        audio.pause();
        setIsPlaying(false);
      } else {
        try {
          await audio.play();
          setIsPlaying(true);
        } catch (err) {
          console.warn('HTML5 audio play error:', err);
          setIsPlaying(true);
        }
      }
    } else {
      setIsPlaying((prev) => !prev);
    }
  };

  const handleBarClick = (index: number) => {
    const nextSeconds = Math.round((index / 72) * totalSeconds);
    const audio = audioRef.current;
    if (audio && audioUrl) {
      try {
        audio.currentTime = nextSeconds;
      } catch {
        // ignore
      }
    }
    setCurrentSeconds(nextSeconds);
    if (onSeek) onSeek(nextSeconds);
  };

  const cycleSpeed = () => {
    const speeds: Array<'1×' | '1.25×' | '1.5×' | '2×'> = ['1×', '1.25×', '1.5×', '2×'];
    const nextIndex = (speeds.indexOf(speed) + 1) % speeds.length;
    setSpeed(speeds[nextIndex]);
  };

  return (
    <section
      aria-label="Audio player"
      className={`relative overflow-hidden p-5 px-6 rounded-card-lg bg-surface border border-line flex flex-wrap items-center gap-5 ${className}`}
    >
      {/* Real HTML5 Audio Element */}
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          preload="auto"
          onTimeUpdate={(e) => {
            const cur = Math.floor((e.currentTarget as HTMLAudioElement).currentTime);
            setCurrentSeconds(cur);
          }}
          onEnded={() => {
            setIsPlaying(false);
            setCurrentSeconds(0);
          }}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
        />
      )}

      {/* Arch Play Button */}
      <button
        type="button"
        onClick={togglePlay}
        aria-label={isPlaying ? 'Pause' : 'Play'}
        className="relative shrink-0 w-14 h-16 rounded-t-full rounded-b-xl border-0 bg-accent text-accent-ink flex items-center justify-center cursor-pointer transition-transform active:scale-95 shadow-xs"
      >
        {isPlaying ? (
          <div className="flex gap-1 items-center justify-center">
            <span className="w-1.5 h-5 bg-current rounded-xs" />
            <span className="w-1.5 h-5 bg-current rounded-xs" />
          </div>
        ) : (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M8 5v14l11-7z" />
          </svg>
        )}

        {/* Ring pulse animation */}
        <span
          aria-hidden="true"
          className={`absolute inset-0 rounded-t-full rounded-b-xl border-2 border-accent pointer-events-none ${
            isPlaying ? 'animate-ring' : ''
          }`}
        />
      </button>

      {/* Waveform and Timestamps */}
      <div className="flex-1 basis-80 min-w-0 flex flex-col gap-2">
        <div
          className="flex items-center gap-0.75 h-12 overflow-hidden select-none"
          aria-hidden="true"
        >
          {barHeights.map((h, i) => {
            const isPlayed = i < playedIndex;
            const isNear = isPlaying && i >= playedIndex - 6 && i <= playedIndex;
            return (
              <button
                key={i}
                type="button"
                onClick={() => handleBarClick(i)}
                className="flex-1 min-w-0.75 max-w-1.25 h-full flex items-center justify-center group focus:outline-none cursor-pointer"
                aria-label={`Seek to bar ${i}`}
              >
                <span
                  className={`w-full rounded-xs origin-center transition-colors ${
                    isPlayed ? 'bg-accent' : 'bg-wave'
                  } ${isNear ? 'animate-breathe' : ''}`}
                  style={{
                    height: `${h}px`,
                    animationDelay: isNear ? `${(-(i * 0.11)).toFixed(2)}s` : undefined,
                  }}
                />
              </button>
            );
          })}
        </div>

        {/* Tabular Timestamps */}
        <div className="flex justify-between text-micro text-muted font-mono tabular-nums">
          <span>{formatTime(currentSeconds)}</span>
          <span>{formatTime(totalSeconds)}</span>
        </div>
      </div>

      {/* Speed Switcher */}
      <button
        type="button"
        onClick={cycleSpeed}
        className="h-9 px-3 rounded-lg border border-line bg-transparent text-ink text-caption cursor-pointer hover:bg-surface-2 transition-colors font-mono"
      >
        {speed}
      </button>
    </section>
  );
}
