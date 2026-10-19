'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/icons/Icon';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useWorkspaceUIStore } from '@/lib/client-store';
import { useFolderActions, useFolders, useMoveNote, useNotes } from '@/lib/swr';

export const NOTE_DRAG_TYPE = 'application/x-sada-note';
const DEFAULT_FOLDER = 'General'; // fixed bucket: cannot be renamed or deleted (mirrors the API)

export interface FolderListProps {
  className?: string;
}

export function FolderList({ className = '' }: FolderListProps) {
  const { selectedFolder, setSelectedFolder } = useWorkspaceUIStore();
  const { folders, isLoading: foldersLoading } = useFolders();
  const { rawNotes } = useNotes();
  const { create, rename, remove } = useFolderActions();
  const moveNote = useMoveNote();

  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const submitting = useRef(false);

  const notesByFolder = useMemo(() => {
    const map = new Map<string, Array<{ id: string; title: string }>>();
    for (const n of rawNotes) {
      const key = n.folder || DEFAULT_FOLDER;
      map.set(key, [...(map.get(key) ?? []), { id: n.id, title: n.title }]);
    }
    return map;
  }, [rawNotes]);

  const toggle = (name: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (!next.delete(name)) next.add(name);
      return next;
    });

  const startCreate = () => {
    setRenaming(null);
    setDraft('');
    setError(null);
    setCreating(true);
  };
  const startRename = (name: string) => {
    setCreating(false);
    setDraft(name);
    setError(null);
    setRenaming(name);
  };
  const cancelEdit = () => {
    setCreating(false);
    setRenaming(null);
    setError(null);
  };

  // Enter / blur both land here; the ref stops the blur that follows Enter from submitting twice.
  const submitEdit = async () => {
    if (submitting.current) return;
    const name = draft.trim();
    if (!name || (renaming && name === renaming)) return cancelEdit();

    submitting.current = true;
    try {
      if (renaming) {
        await rename(renaming, name);
        if (selectedFolder === renaming) setSelectedFolder(name);
      } else {
        await create(name);
        setExpanded((prev) => new Set(prev).add(name));
      }
      cancelEdit();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      submitting.current = false;
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await remove(toDelete);
      if (selectedFolder === toDelete) setSelectedFolder(null);
      setToDelete(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the folder');
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleDrop = (e: React.DragEvent, folder: string) => {
    e.preventDefault();
    setDropTarget(null);
    const noteId = e.dataTransfer.getData(NOTE_DRAG_TYPE);
    if (!noteId) return;
    const current = rawNotes.find((n) => n.id === noteId)?.folder || DEFAULT_FOLDER;
    if (current === folder) return;
    setExpanded((prev) => new Set(prev).add(folder));
    moveNote(noteId, folder).catch((err) => setError(err instanceof Error ? err.message : 'Could not move the note'));
  };

  const editor = (
    <input
      autoFocus
      value={draft}
      maxLength={60}
      aria-label={renaming ? `Rename folder ${renaming}` : 'New folder name'}
      placeholder="Folder name"
      onChange={(e) => {
        setDraft(e.target.value);
        if (error) setError(null);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') submitEdit();
        if (e.key === 'Escape') cancelEdit();
      }}
      onBlur={submitEdit}
      dir="auto"
      className="flex-1 min-w-0 h-8 px-2 rounded-lg border border-accent bg-surface text-ink text-caption focus:outline-none"
    />
  );

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <div className="flex items-center justify-between px-3.5 pb-1">
        <span className="text-micro font-semibold tracking-wider text-muted uppercase">Folders</span>
        <button
          type="button"
          onClick={startCreate}
          aria-label="New folder"
          title="New folder"
          className="w-6 h-6 rounded-md flex items-center justify-center text-muted hover:text-ink hover:bg-surface-2 transition-colors border-0 bg-transparent cursor-pointer"
        >
          <Icon name="plus" size={15} strokeWidth={2} />
        </button>
      </div>

      {folders.length === 0 && !creating && !foldersLoading && (
        <p className="m-0 px-3.5 py-1 text-micro text-muted">No folders yet. Tap + to create one.</p>
      )}

      {folders.map((f) => {
        const isSelected = selectedFolder === f.name;
        const isOpen = expanded.has(f.name);
        const isDrop = dropTarget === f.name;
        const items = notesByFolder.get(f.name) ?? [];
        const isFixed = f.name === DEFAULT_FOLDER;

        return (
          <div key={f.name} className="flex flex-col">
            {renaming === f.name ? (
              <div className="flex items-center gap-1.5 py-1 px-2">{editor}</div>
            ) : (
              <div
                onDragOver={(e) => {
                  if (!e.dataTransfer.types.includes(NOTE_DRAG_TYPE)) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  setDropTarget(f.name);
                }}
                onDragLeave={() => setDropTarget((t) => (t === f.name ? null : t))}
                onDrop={(e) => handleDrop(e, f.name)}
                className={`group flex items-center gap-1 rounded-lg transition-colors ${
                  isDrop
                    ? 'bg-accent-soft ring-2 ring-accent'
                    : isSelected
                      ? 'bg-accent-soft text-accent-text'
                      : 'hover:bg-surface-2'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggle(f.name)}
                  aria-label={`${isOpen ? 'Collapse' : 'Expand'} ${f.name}`}
                  aria-expanded={isOpen}
                  className="w-6 h-8 flex items-center justify-center text-muted border-0 bg-transparent cursor-pointer shrink-0 ps-1"
                >
                  <Icon name={isOpen ? 'chevron-down' : 'chevron-right'} size={14} />
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedFolder(f.name)}
                  aria-pressed={isSelected}
                  className={`flex-1 min-w-0 flex items-center gap-2 py-2 pe-1 text-caption border-0 bg-transparent cursor-pointer text-start ${
                    isSelected ? 'text-accent-text font-medium' : 'text-ink'
                  }`}
                >
                  <Icon name="folder" size={17} className={isSelected ? 'text-accent-text' : 'text-muted'} />
                  <span dir="auto" className="flex-1 truncate">{f.name}</span>
                  <span className="text-micro text-muted font-mono">{f.count}</span>
                </button>

                {!isFixed && (
                  <span className="flex items-center opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity pe-1">
                    <button
                      type="button"
                      onClick={() => startRename(f.name)}
                      aria-label={`Rename folder ${f.name}`}
                      title="Rename"
                      className="w-6 h-6 rounded-md flex items-center justify-center text-muted hover:text-ink border-0 bg-transparent cursor-pointer text-micro"
                    >
                      ✎
                    </button>
                    <button
                      type="button"
                      onClick={() => setToDelete(f.name)}
                      aria-label={`Delete folder ${f.name}`}
                      title="Delete"
                      className="w-6 h-6 rounded-md flex items-center justify-center text-muted hover:text-red border-0 bg-transparent cursor-pointer"
                    >
                      <Icon name="delete" size={13} />
                    </button>
                  </span>
                )}
              </div>
            )}

            {/* Notes arranged beneath the folder; each can be dragged to another folder */}
            {isOpen && (
              <ul className="m-0 mt-0.5 mb-1 ms-7 ps-2 border-s border-line list-none flex flex-col gap-0.5">
                {items.length === 0 ? (
                  <li className="py-1 text-micro text-muted">Empty. Drag a note here.</li>
                ) : (
                  items.map((n) => (
                    <li key={n.id}>
                      <Link
                        href={`/notes/${n.id}`}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData(NOTE_DRAG_TYPE, n.id);
                          e.dataTransfer.effectAllowed = 'move';
                        }}
                        dir="auto"
                        className="block truncate py-1 px-2 rounded-md text-micro text-ink no-underline hover:bg-surface-2"
                      >
                        {n.title}
                      </Link>
                    </li>
                  ))
                )}
              </ul>
            )}
          </div>
        );
      })}

      {creating && (
        <div className="flex items-center gap-1.5 py-1 px-2">
          <Icon name="folder" size={17} className="text-muted shrink-0" />
          {editor}
        </div>
      )}

      {error && (
        <p role="alert" className="m-0 px-3.5 pt-1 text-micro text-red">
          {error}
        </p>
      )}

      <ConfirmDialog
        isOpen={!!toDelete}
        title="Delete this folder?"
        description={`"${toDelete ?? ''}" will be removed. Its notes are kept and move to "${DEFAULT_FOLDER}".`}
        confirmLabel="Delete folder"
        variant="danger"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
