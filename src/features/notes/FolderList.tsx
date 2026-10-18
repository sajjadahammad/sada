import React from 'react';
import Link from 'next/link';
import { FolderItem } from '@/types/note';
import { Icon } from '@/components/icons/Icon';

export interface FolderListProps {
  folders: FolderItem[];
  className?: string;
}

export function FolderList({ folders, className = '' }: FolderListProps) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <div className="text-micro font-semibold tracking-wider text-muted px-3.5 pb-1 uppercase">
        FOLDERS
      </div>
      {folders.map((f) => (
        <Link
          key={f.name}
          href={`/notes?folder=${encodeURIComponent(f.name)}`}
          className="flex items-center gap-2.5 py-2 px-3.5 rounded-lg text-caption text-ink hover:bg-surface-2 transition-colors"
        >
          <Icon name="folder" size={18} className="text-muted" />
          <span className="flex-1 truncate">{f.name}</span>
          <span className="text-micro text-muted font-mono">{f.count}</span>
        </Link>
      ))}
    </div>
  );
}
