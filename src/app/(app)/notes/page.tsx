'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { WorkspaceShell } from '@/components/layout/WorkspaceShell';
import { Icon } from '@/components/icons/Icon';
import { HeroCard } from '@/features/notes/HeroCard';
import { NoteList } from '@/features/notes/NoteList';
import { WaitingOnYouCard } from '@/features/notes/WaitingOnYouCard';
import { AskSuggestionsCard } from '@/features/notes/AskSuggestionsCard';
import { NoteItem } from '@/types/note';
import { WaitingTask } from '@/types/task';
import { useFolders, useMoveNote, useNotes, useTasks } from '@/lib/swr';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useWorkspaceUIStore } from '@/lib/client-store';

export default function NotesPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Zustand workspace store for global UI state
  const {
    searchQuery,
    setSearchQuery,
    selectedFolder,
    setSelectedFolder,
    selectedTag,
    setSelectedTag,
    clearFilters,
  } = useWorkspaceUIStore();

  // SWR cached workspace notes and tasks
  const { notes, isLoading: isNotesLoading, mutate: mutateNotes } = useNotes();
  const { tasks, isLoading: isTasksLoading, mutate: mutateTasks } = useTasks();
  const { folders } = useFolders();
  const moveNote = useMoveNote();

  const [noteToDelete, setNoteToDelete] = useState<{ id: string; title: string } | null>(null);
  const [isDeletingNote, setIsDeletingNote] = useState(false);

  const handleConfirmDeleteNote = async () => {
    if (!noteToDelete) return;
    const targetId = noteToDelete.id;
    setIsDeletingNote(true);
    try {
      // Optimistically remove note from local SWR cache immediately
      mutateNotes(
        (current) =>
          current
            ? { ...current, notes: current.notes.filter((n) => n.id !== targetId) }
            : current,
        false
      );

      const res = await fetch(`/api/notes/${targetId}`, { method: 'DELETE' });
      if (!res.ok) {
        console.error('Failed to delete note:', await res.text());
      }
      await mutateNotes();
      await mutateTasks();
    } catch (err) {
      console.error('Failed to delete note:', err);
      await mutateNotes();
    } finally {
      setIsDeletingNote(false);
      setNoteToDelete(null);
    }
  };

  const handleToggleTask = async (task: WaitingTask, isCompleted: boolean) => {
    try {
      await fetch('/api/tasks', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: task.id, status: isCompleted ? 'completed' : 'pending' }),
      });
      mutateTasks();
    } catch (err) {
      console.warn('Failed to toggle task:', err);
    }
  };

  // Handle Audio File Upload
  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('language', 'auto');

      const transcribeRes = await fetch('/api/transcribe', {
        method: 'POST',
        body: formData,
      });

      if (!transcribeRes.ok) {
        throw new Error('Transcription failed');
      }

      const data = await transcribeRes.json();
      const detectedLang = data.detected_language || 'ar';
      const isAr = detectedLang === 'ar' || detectedLang === '[BH]' || detectedLang === '[msa]';

      // Save real note to Supabase API
      const noteRes = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: data.id,
          title: file.name.replace(/\.[^/.]+$/, ''),
          detected_language: detectedLang,
          duration_seconds: data.duration_seconds || 30,
          folder: isAr ? 'تسجيلات حديثة' : 'Recent Recordings',
          tags: ['uploaded', detectedLang],
          text: data.text || '',
          segments: data.segments || [
            { id: 's1', start: 0, end: data.duration_seconds || 30, text: data.text || '' },
          ],
          summary: data.summary || data.text,
        }),
      });

      const noteData = await noteRes.json();
      const newId = noteData?.note?.id || data.id;

      // Revalidate notes in SWR cache immediately
      await mutateNotes();

      if (Array.isArray(data.tasks) && data.tasks.length > 0 && newId) {
        await fetch('/api/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tasks: data.tasks.map((t: { title: string; due_date?: string; source_excerpt?: string }) => ({
              title: t.title,
              due_date: t.due_date,
              source_note_id: newId,
              source_excerpt: t.source_excerpt || data.text,
            })),
          }),
        }).catch(console.warn);

        // Revalidate tasks in SWR cache
        await mutateTasks();
      }

      if (newId) {
        router.push(`/notes/${newId}`);
      }
    } catch (err) {
      console.error('File upload failed:', err);
    } finally {
      setIsUploading(false);
    }
  };

  // Filter notes by search query, folder, and tag from Zustand store
  const filteredNotes = useMemo(() => {
    return notes.filter((n) => {
      if (selectedFolder && n.folder !== selectedFolder) {
        return false;
      }
      if (selectedTag) {
        const langMatch = n.lang && n.lang.toLowerCase().includes(selectedTag.toLowerCase());
        const tagMatch =
          Array.isArray(n.tags) &&
          n.tags.some((t: string) => t.toLowerCase().includes(selectedTag.toLowerCase()));
        if (!langMatch && !tagMatch) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches =
          n.title.toLowerCase().includes(q) ||
          (n.text && n.text.toLowerCase().includes(q)) ||
          (n.folder && n.folder.toLowerCase().includes(q));
        if (!matches) return false;
      }
      return true;
    });
  }, [notes, searchQuery, selectedFolder, selectedTag]);

  return (
    <WorkspaceShell
      currentRoute="notes"
      showCenterOnMobile
      headerCenter={
        <div className="relative w-full">
          <div className="absolute inset-y-0 start-3.5 flex items-center pointer-events-none text-muted">
            <Icon name="search" size={18} />
          </div>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes, transcripts, tags.. ابحث في ملاحظاتك"
            className="w-full h-11 ps-10 pe-4 rounded-xl border border-line bg-surface-2 text-ink placeholder:text-muted text-body focus:outline-none focus:border-accent transition-colors"
          />
        </div>
      }
    >
      {/* Hidden Audio File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        onChange={handleFileChange}
        className="hidden"
        aria-hidden="true"
      />

      {/* Dashboard Main Scrollable Area */}
      <main className="p-7 px-6 sm:px-10 pb-16 flex flex-col gap-7">
          {/* Hero Banner with Instant Audio Actions */}
          <HeroCard onUploadClick={handleUploadClick} isUploading={isUploading} />

          {/* Active Filter Chips */}
          {(selectedFolder || selectedTag || searchQuery) && (
            <div className="flex items-center gap-2 flex-wrap text-caption animate-fade-up">
              <span className="text-muted">Filtering by:</span>
              {selectedFolder && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-soft text-accent-text font-medium">
                  Folder: {selectedFolder}
                  <button
                    type="button"
                    onClick={() => setSelectedFolder(null)}
                    className="hover:opacity-75 cursor-pointer border-0 bg-transparent p-0 text-current font-bold"
                  >
                    ×
                  </button>
                </span>
              )}
              {selectedTag && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-soft text-gold font-medium">
                  Tag: {selectedTag}
                  <button
                    type="button"
                    onClick={() => setSelectedTag(null)}
                    className="hover:opacity-75 cursor-pointer border-0 bg-transparent p-0 text-current font-bold"
                  >
                    ×
                  </button>
                </span>
              )}
              {searchQuery && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-2 text-ink font-medium">
                  &quot;{searchQuery}&quot;
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="hover:opacity-75 cursor-pointer border-0 bg-transparent p-0 text-current font-bold"
                  >
                    ×
                  </button>
                </span>
              )}
              <button
                type="button"
                onClick={clearFilters}
                className="text-micro text-muted hover:text-red hover:underline border-0 bg-transparent cursor-pointer font-medium"
              >
                Clear all filters
              </button>
            </div>
          )}

          {/* Main Workspace Layout */}
          <div className="flex flex-col lg:flex-row gap-7 items-stretch">
            {/* Real Notes List */}
            <NoteList
              initialNotes={filteredNotes}
              onDeleteNote={(id, title) => setNoteToDelete({ id, title })}
              isLoading={isNotesLoading}
              folders={folders.map((f) => f.name)}
              onMoveNote={(id, folder) => moveNote(id, folder).catch((err) => console.error('Move failed:', err))}
              className="h-full flex flex-col"
            />

            {/* Right Information Rail */}
            <aside className="w-full lg:w-85 shrink-0 flex flex-col gap-5">
              <WaitingOnYouCard tasks={tasks} isLoading={isTasksLoading} onToggleTask={handleToggleTask} />
              <AskSuggestionsCard notes={notes} tasks={tasks} isLoading={isNotesLoading} />
            </aside>
          </div>
        </main>

        <ConfirmDialog
          isOpen={!!noteToDelete}
          title="Delete this note?"
          description={`"${noteToDelete?.title || 'This voice note'}" and its audio recording will be permanently deleted.`}
          confirmLabel="Delete note"
          variant="danger"
          loading={isDeletingNote}
          onConfirm={handleConfirmDeleteNote}
          onCancel={() => setNoteToDelete(null)}
        />
    </WorkspaceShell>
  );
}
