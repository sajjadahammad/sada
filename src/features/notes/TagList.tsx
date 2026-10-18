import React from 'react';

export interface TagListProps {
  tags: string[];
  className?: string;
  onTagClick?: (tag: string) => void;
}

export function TagList({ tags, className = '', onTagClick }: TagListProps) {
  return (
    <div className={`flex flex-col gap-2.5 px-3.5 ${className}`}>
      <div className="text-micro font-semibold tracking-wider text-muted uppercase">
        TAGS
      </div>
      <div className="flex flex-wrap gap-1.5">
        {tags.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => onTagClick && onTagClick(tag)}
            className="text-micro px-2.5 py-1 rounded-full border border-line text-ink hover:border-muted transition-colors cursor-pointer"
          >
            {tag}
          </button>
        ))}
      </div>
    </div>
  );
}
