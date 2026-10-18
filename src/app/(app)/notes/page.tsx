'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Icon } from '@/components/icons/Icon';
import { HeroCard } from '@/features/notes/HeroCard';
import { NoteList } from '@/features/notes/NoteList';
import { WaitingOnYouCard } from '@/features/notes/WaitingOnYouCard';
import { AskSuggestionsCard } from '@/features/notes/AskSuggestionsCard';
import { mockNotes } from '@/mocks/notes';
import { mockWaitingTasks } from '@/mocks/tasks';
import { NoteItem } from '@/types/note';
import { WaitingTask } from '@/types/task';

import { useUser } from '@/lib/supabase/useUser';

export default function NotesPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user, signOut } = useUser();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [tasks, setTasks] = useState<WaitingTask[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch live workspace notes and tasks from Supabase/Store
  useEffect(() => {
    async function loadWorkspace() {
      try {
        const [notesRes, tasksRes] = await Promise.all([
          fetch('/api/notes'),
          fetch('/api/tasks'),
        ]);

        if (notesRes.ok) {
          const notesData = await notesRes.json();
          if (Array.isArray(notesData.notes)) {
            const mappedNotes: NoteItem[] = notesData.notes.map((n: {
              id: string;
              title: string;
              detected_language?: string;
              folder?: string;
              duration_seconds?: number;
              text?: string;
              created_at?: string;
            }) => {
              const lang = n.detected_language === 'ar' ? 'Arabic' : 'English';
              const glyph = n.detected_language === 'ar' ? 'ع' : 'EN';
              const mins = Math.floor((n.duration_seconds || 60) / 60);
              const secs = (n.duration_seconds || 60) % 60;
              const durationStr = `${mins}:${secs < 10 ? '0' : ''}${secs}`;

              return {
                id: n.id,
                glyph,
                title: n.title,
                folder: n.folder || 'General',
                lang,
                duration: durationStr,
                durationSeconds: n.duration_seconds,
                when: 'Recent',
                status: 'Transcribed',
                s: 'done' as const,
                text: n.text,
              };
            });

            // If backend has notes, use real notes. Otherwise fallback to mockNotes.
            setNotes(mappedNotes.length > 0 ? mappedNotes : mockNotes);
          }
        }

        if (tasksRes.ok) {
          const tasksData = await tasksRes.json();
          if (Array.isArray(tasksData.tasks)) {
            const liveTasks: WaitingTask[] = tasksData.tasks
              .filter((t: { status?: string }) => t.status !== 'completed')
              .map((t: { id: string; title: string; source_excerpt?: string }) => ({
                id: t.id,
                title: t.title,
                source: t.source_excerpt || 'Voice note extraction',
              }));

            // Use real tasks from store/Supabase.
            setTasks(liveTasks.length > 0 ? liveTasks : mockWaitingTasks);
          }
        }
      } catch (err) {
        console.error('Failed to load workspace data:', err);
      } finally {
        setIsLoading(false);
      }
    }

    loadWorkspace();
  }, []);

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

      const transcribeData = await transcribeRes.json();

      // Create new note in workspace store
      const noteRes = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: file.name.replace(/\.[^/.]+$/, '') || 'Uploaded voice note',
          detected_language: transcribeData.detected_language || 'ar',
          duration_seconds: Math.round(transcribeData.duration_seconds || 30),
          text: transcribeData.text || '',
          segments: transcribeData.segments || [],
        }),
      });

      if (noteRes.ok) {
        const noteData = await noteRes.json();
        router.push(`/notes/${noteData.note.id}`);
      }
    } catch (err) {
      console.error('Upload error:', err);
      alert('Could not transcribe audio. Please check network and file format.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Handle task toggling
  const handleToggleTask = async (task: WaitingTask, isCompleted: boolean) => {
    if (task.id) {
      try {
        await fetch('/api/tasks', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: task.id,
            status: isCompleted ? 'completed' : 'pending',
          }),
        });
      } catch (err) {
        console.error('Failed to toggle task:', err);
      }
    }
  };

  const filteredNotes = searchQuery.trim()
    ? notes.filter(
        (n) =>
          n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          n.folder.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (n.text && n.text.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : notes;

  return (
    <div
      data-sada="1"
      className="w-full min-h-screen flex flex-col md:flex-row bg-bg text-ink font-ui"
    >
      {/* Hidden File Input for Real Audio Upload */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="audio/*,.flac,.mp3,.ogg,.wav,.webm,.m4a"
        className="hidden"
        aria-hidden="true"
      />

      {/* App Sidebar */}
      <AppSidebar currentRoute="notes" className="hidden md:flex" />

      {/* Main Content Area */}
      <main className="flex-1 basis-140 min-w-0 p-7 px-6 sm:px-10 pb-12 flex flex-col gap-7">
        {/* Top Search & Actions Bar */}
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex-1 basis-80 flex items-center gap-2.5 px-4 h-12 rounded-input bg-surface border border-line focus-within:border-accent transition-colors">
            <Icon name="search" size={18} className="text-muted shrink-0" />
            <span className="sr-only">Search notes</span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes, transcripts, tags… ابحث في ملاحظاتك"
              className="flex-1 min-w-0 border-0 bg-transparent text-body text-ink outline-none placeholder:text-muted"
            />
          </label>

          <Link
            href="/chat"
            className="flex items-center gap-2 h-12 px-4.5 rounded-input border border-line bg-surface text-ink text-body font-medium hover:bg-surface-2 transition-colors"
          >
            <Icon name="chat" size={18} />
            <span>Ask Sada</span>
          </Link>

          <ThemeToggle />

          {/* Account Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowUserMenu(!showUserMenu)}
              aria-label="Account"
              className="w-12 h-12 rounded-t-full rounded-b-xl border-0 bg-gold text-surface font-display text-lg font-semibold flex items-center justify-center cursor-pointer select-none shadow-xs"
            >
              {user?.email ? user.email[0].toUpperCase() : 'S'}
            </button>

            {showUserMenu && (
              <div className="absolute right-0 top-14 w-65 p-4 rounded-card bg-surface border border-line shadow-md flex flex-col gap-3 z-50 animate-fade-up">
                <div className="flex flex-col gap-0.5">
                  <span className="text-caption font-semibold text-ink truncate">
                    {user?.user_metadata?.full_name || (user?.email ? user.email.split('@')[0] : 'Guest User')}
                  </span>
                  <span className="text-micro text-muted truncate">
                    {user?.email || 'Not signed in'}
                  </span>
                </div>
                <div className="h-px bg-line" />
                {user ? (
                  <button
                    type="button"
                    onClick={() => {
                      setShowUserMenu(false);
                      signOut();
                    }}
                    className="flex items-center gap-2 text-caption text-red hover:underline cursor-pointer bg-transparent border-0 p-0 font-medium"
                  >
                    <Icon name="delete" size={16} />
                    <span>Sign out</span>
                  </button>
                ) : (
                  <Link
                    href="/sign-in"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-2 text-caption text-accent-text hover:underline no-underline font-medium"
                  >
                    <span>Sign in with Supabase</span>
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Hero Section */}
        <HeroCard onUploadClick={handleUploadClick} />

        {/* Uploading Notification Bar if Active */}
        {isUploading && (
          <div className="p-3.5 px-5 rounded-input bg-gold-soft text-gold text-body font-medium flex items-center gap-3 animate-pulse-slow">
            <Icon name="upload" size={18} />
            <span>Transcribing audio with IFM Jais-ASR…</span>
          </div>
        )}

        {/* Notes and Side Panels */}
        <div className="flex flex-col lg:flex-row gap-7 items-start">
          <NoteList initialNotes={filteredNotes} />

          <aside className="w-full lg:w-75 shrink-0 flex flex-col gap-5">
            <WaitingOnYouCard tasks={tasks} onToggleTask={handleToggleTask} />
            <AskSuggestionsCard />
          </aside>
        </div>
      </main>
    </div>
  );
}
