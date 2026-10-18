import React from 'react';
import Link from 'next/link';
import { GirihPattern } from '@/components/brand/GirihPattern';
import { LogoMark } from '@/components/brand/LogoMark';
import { AuthDemoCard } from './AuthDemoCard';

export interface AuthHeroPanelProps {
  className?: string;
}

export function AuthHeroPanel({ className = '' }: AuthHeroPanelProps) {
  return (
    <section
      className={`relative overflow-hidden flex-1 basis-130 min-h-105 p-10 sm:p-14 bg-hero-bg text-hero-ink flex flex-col justify-between gap-10 select-none ${className}`}
    >
      {/* Drifting Girih Pattern Background */}
      <GirihPattern tile="auth" drift strokeColor="var(--hero-pattern)" />

      {/* Brand Logo Header */}
      <Link
        href="/notes"
        className="relative flex items-center gap-3 text-hero-ink no-underline focus:outline-none"
      >
        <LogoMark size={40} />
        <span className="font-display text-title font-semibold tracking-wide">
          Sada
        </span>
      </Link>

      {/* Center Hero Headlines */}
      <div className="relative flex flex-col gap-2.5 max-w-130">
        <div
          lang="ar"
          className="font-display text-8xl sm:text-9xl font-semibold leading-none text-hero-accent animate-fade-up"
        >
          صدى
        </div>
        <h1 className="m-0 mt-3 font-display text-title-lg sm:text-display font-semibold leading-snug animate-fade-up">
          Your client speaks once. The work comes back organized.
        </h1>
      </div>

      {/* Real-time Demo Waveform Card */}
      <AuthDemoCard />

      {/* Arabic Brand Motif Slogan */}
      <div
        lang="ar"
        dir="rtl"
        className="relative font-accent text-title-sm sm:text-2xl text-hero-accent text-start"
      >
        تكلّم. نظّم. نفّذ.
      </div>
    </section>
  );
}
