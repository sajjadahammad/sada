'use client';

import React, { useEffect, useState } from 'react';
import { Icon } from '@/components/icons/Icon';

export interface ThemeToggleProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function ThemeToggle({ className = '', size = 'md' }: ThemeToggleProps) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const current = document.documentElement.getAttribute('data-theme') as 'light' | 'dark';
    if (current) {
      setTheme(current);
    }
  }, []);

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('sada_theme', next);
    } catch (e) {}
  };

  const isDark = theme === 'dark';
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={`rounded-input p-2.5 text-muted hover:text-ink hover:bg-surface-2 transition-colors duration-400 cursor-pointer flex items-center justify-center focus:outline-none ${className}`}
    >
      {mounted && isDark ? (
        <Icon name="sun" size={20} className="text-gold animate-fade-up" />
      ) : (
        <Icon name="moon" size={20} className="text-ink animate-fade-up" />
      )}
    </button>
  );
}
