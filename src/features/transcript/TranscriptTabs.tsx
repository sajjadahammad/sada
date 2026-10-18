import React from 'react';
import { TabType } from '@/types/transcript';

export interface TranscriptTabsProps {
  currentTab: TabType;
  onTabChange: (tab: TabType) => void;
  className?: string;
}

export function TranscriptTabs({
  currentTab,
  onTabChange,
  className = '',
}: TranscriptTabsProps) {
  const tabs: TabType[] = ['Timed segments', 'Edited text', 'Original'];

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 p-3.5 px-4.5 border-b border-line ${className}`}
    >
      <div className="flex gap-1 p-1 rounded-xl bg-surface-2">
        {tabs.map((tab) => {
          const isActive = currentTab === tab;
          return (
            <button
              key={tab}
              type="button"
              aria-pressed={isActive}
              onClick={() => onTabChange(tab)}
              className={`h-8.5 px-3.5 rounded-lg border-0 text-caption cursor-pointer transition-all ${
                isActive
                  ? 'bg-surface text-ink font-semibold shadow-xs'
                  : 'bg-transparent text-muted hover:text-ink font-normal'
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      <div className="text-micro text-muted">
        Times are approximate chunk starts, not speaker turns
      </div>
    </div>
  );
}
