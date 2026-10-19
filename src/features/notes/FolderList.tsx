'use client';

import React from 'react';
import { FolderItem } from '@/types/note';
import { Icon } from '@/components/icons/Icon';
import { useWorkspaceUIStore } from '@/lib/client-store';

export interface FolderListProps {
  folders: FolderItem[];
  className?: string;
}

export function FolderList({ folders, className = '' }: FolderListProps) {
  const { selectedFolder, setSelectedFolder } = useWorkspaceUIStore();

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <div className="text-micro font-semibold tracking-wider text-muted px-3.5 pb-1 uppercase">
        FOLDERS
      </div>
      {folders.map((f) => {
        const isSelected = selectedFolder === f.name;
        return (
          <button
            key={f.name}
            type="button"
            onClick={() => setSelectedFolder(f.name)}
            className={`flex items-center gap-2.5 py-2 px-3.5 rounded-lg text-caption transition-colors border-0 cursor-pointer text-start ${
              isSelected
                ? 'bg-accent-soft text-accent-text font-medium'
                : 'text-ink hover:bg-surface-2 bg-transparent'
            }`}
          >
            <Icon
              name="folder"
              size={18}
              className={isSelected ? 'text-accent-text' : 'text-muted'}
            />
            <span className="flex-1 truncate">{f.name}</span>
            <span className="text-micro text-muted font-mono">{f.count}</span>
          </button>
        );
      })}
    </div>
  );
}
