'use client';

import React, { useState } from 'react';
import { TranscriptSegment, TabType } from '@/types/transcript';
import { TranscriptTabs } from './TranscriptTabs';
import { SegmentRow } from './SegmentRow';

export interface SegmentListProps {
  segments: TranscriptSegment[];
  activeSegmentIndex?: number;
  onPlayFrom?: (time: string) => void;
  className?: string;
}

export function SegmentList({
  segments,
  activeSegmentIndex: controlledActiveIndex,
  onPlayFrom,
  className = '',
}: SegmentListProps) {
  const [currentTab, setCurrentTab] = useState<TabType>('Timed segments');
  const [internalActiveIndex, setInternalActiveIndex] = useState<number>(2); // 1:12 active default

  const activeSegmentIndex =
    controlledActiveIndex !== undefined ? controlledActiveIndex : internalActiveIndex;

  const handlePlayFrom = (time: string, index: number) => {
    setInternalActiveIndex(index);
    if (onPlayFrom) onPlayFrom(time);
  };

  return (
    <section
      className={`rounded-card-lg bg-surface border border-line overflow-hidden flex flex-col ${className}`}
    >
      <TranscriptTabs currentTab={currentTab} onTabChange={setCurrentTab} />

      <div className="flex flex-col p-2">
        {currentTab === 'Timed segments' && (
          <div className="flex flex-col">
            {segments.map((s, i) => (
              <SegmentRow
                key={i}
                segment={s}
                index={i}
                isActive={i === activeSegmentIndex}
                onPlayFrom={(time) => handlePlayFrom(time, i)}
              />
            ))}
          </div>
        )}

        {currentTab === 'Edited text' && (
          <div className="p-4 flex flex-col gap-3">
            <p className="m-0 text-body leading-relaxed">
              السلام عليكم، بخصوص الـ landing page اللي سويتها الأسبوع الماضي، عندي كم ملاحظة. نبي نغيّر الـ hero section، وإذا تقدر ترسل لنا النسخة الجديدة قبل يوم الخميس يكون ممتاز. والـ logo يكون أوضح شوي على الخلفية الداكنة، حالياً ما يبين.
            </p>
            <p className="m-0 text-body leading-relaxed">
              Also the pricing section needs three tiers, not two. Basic, Studio and Agency. وبعد ما تخلص الـ homepage أرسل لي الـ invoice على الإيميل. That’s everything for now. Thanks, talk soon!
            </p>
          </div>
        )}

        {currentTab === 'Original' && (
          <div className="p-4 flex flex-col gap-2 font-mono text-caption text-muted whitespace-pre-wrap">
            {segments.map((s) => `[${s.time}] ${s.text}`).join('\n')}
          </div>
        )}
      </div>
    </section>
  );
}
