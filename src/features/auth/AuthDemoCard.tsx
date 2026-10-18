import React from 'react';
import { Waveform } from '@/components/motion/Waveform';
import { Icon } from '@/components/icons/Icon';

export interface AuthDemoCardProps {
  className?: string;
}

export function AuthDemoCard({ className = '' }: AuthDemoCardProps) {
  const demoItems = [
    { text: 'Rework the hero section', at: '0:41', delay: '0s' },
    { text: 'جعل الشعار أوضح على الخلفية الداكنة', at: '1:12', delay: '0.5s' },
    { text: 'Three pricing tiers', at: '1:48', delay: '1s' },
  ];

  return (
    <div
      className={`relative self-start w-full max-w-105 p-4.5 rounded-card-lg bg-hero-window border border-hero-line flex flex-col gap-3 select-none ${className}`}
      aria-hidden="true"
    >
      {/* Voice Memo Row */}
      <div className="flex items-center gap-3">
        <div className="shrink-0 w-9.5 h-11 rounded-t-full rounded-b-xl bg-hero-accent text-hero-bg flex items-center justify-center">
          <Icon name="record" size={18} strokeWidth={2} />
        </div>

        <div className="flex-1 flex items-center gap-0.75 h-8">
          <Waveform variant="auth" />
        </div>

        <span className="text-micro opacity-75 font-mono">0:41</span>
      </div>

      {/* Cycling Extracted Tasks */}
      <div className="flex flex-col gap-2">
        {demoItems.map((d, i) => (
          <div
            key={i}
            className="flex items-center gap-2.5 p-2.5 px-3 rounded-xl bg-hero-chip text-caption animate-cycle"
            style={{ animationDelay: d.delay }}
          >
            <span className="shrink-0 w-4.5 h-4.5 rounded-md border-1.5 border-hero-accent" />
            <span dir="auto" className="flex-1 truncate">
              {d.text}
            </span>
            <span className="text-micro text-hero-accent font-mono">
              {d.at}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
