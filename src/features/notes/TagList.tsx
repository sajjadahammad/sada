'use client';

import React from 'react';
import { useWorkspaceUIStore } from '@/lib/client-store';

export interface TagListProps {
  tags: string[];
  className?: string;
  onTagClick?: (tag: string) => void;
}

export function TagList({ tags, className = '', onTagClick }: TagListProps) {
  const { selectedTag, setSelectedTag } = useWorkspaceUIStore();

  const handleTag = (tag: string) => {
    setSelectedTag(tag);
    if (onTagClick) onTagClick(tag);
  };

  return (
    <div className={`flex flex-col gap-2.5 px-3.5 ${className}`}>
      <div className="text-micro font-semibold tracking-wider text-muted uppercase">
        TAGS
      </div>
      <div className="flex flex-wrap gap-1.5">
        {tags.map((tag) => {
          const isSelected = selectedTag === tag;
          return (
            <button
              key={tag}
              type="button"
              onClick={() => handleTag(tag)}
              className={`text-micro px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-accent text-accent-ink border-accent font-semibold shadow-xs'
                  : 'border-line text-ink hover:border-muted bg-transparent'
              }`}
            >
              {tag}
            </button>
          );
        })}
      </div>
    </div>
  );
}
