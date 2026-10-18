'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Icon } from '@/components/icons/Icon';
import { HeroCard } from '@/features/notes/HeroCard';
import { NoteList } from '@/features/notes/NoteList';
import { WaitingOnYouCard } from '@/features/notes/WaitingOnYouCard';
import { AskSuggestionsCard } from '@/features/notes/AskSuggestionsCard';
import { NoteItem, FolderItem } from '@/types/note';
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

  // Fetch live workspace notes and tasks from Supabase API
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
              tags?: string[];
            }) => {
              const isAr =
                n.detected_language === 'ar' ||
                n.detected_language === '[BH]' ||
                n.detected_language === '[msa]';
              const lang = isAr ? 'Arabic' : 'English';
              const glyph = isAr ? 'ع' : 'EN';
              const mins = Math.floor((n.duration_seconds || 0) / 60);
              const secs = (n.duration_seconds || 0) % 60;
              const durationStr = `${mins}:${secs < 10 ? '0' : ''}${secs}`;

              let when = 'Recent';
              if (n.created_at) {
                const d = new Date(n.created_at);
                when = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              }

              return {
                id: n.id,
                glyph,
                title: n.title,
                folder: n.folder || 'Recent Recordings',
                lang,
                duration: durationStr,
                durationSeconds: n.duration_seconds || 0,
                when,
                status: 'Transcribed',
                s: 'done' as const,
                text: n.text,
              };
            });

            // Use strictly real user notes — zero dummy data
            setNotes(mappedNotes);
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

            // Use strictly real tasks — zero dummy data
            setTasks(liveTasks);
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

  // Compute dynamic folders from real user notes
  const dynamicFolders = useMemo<FolderItem[]>(() => {
    const counts: Record<string, number> = {};
    notes.forEach((n) => {
      const f = n.folder || 'Recent Recordings';
      counts[f] = (counts[f] || 0) + 1;
    });
    return Object.entries(counts).map(([name, count]) => ({
      name,
      count,
    }));
  }, [notes]);

  // Compute dynamic tags from real user notes
  const dynamicTags = useMemo<string[]>(() => {
    const tagSet = new Set<string>();
    notes.forEach((n) => {
      // Add language tag
      if (n.lang) tagSet.add(n.lang.toLowerCase());
    });
    return Array.from(tagSet);
  }, [notes]);

  // Total recorded duration
  const totalDuration = useMemo(() => {
    return notes.reduce((acc, n) => acc + (n.durationSeconds || 0), 0);
  }, [notes]);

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

  // Filter notes by search query
  const filteredNotes = useMemo(() => {
    if (!searchQuery.trim()) return notes;
    const q = searchQuery.toLowerCase();
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        (n.text && n.text.toLowerCase().includes(q)) ||
        (n.folder && n.folder.toLowerCase().includes(q))
    );
  }, [notes, searchQuery]);

  return (
    <div
      data-sada="1"
      className="w-full min-h-screen bg-bg text-ink font-ui flex flex-col md:flex-row overflow-x-hidden"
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

      {/* Dynamic Left Sidebar */}
      <AppSidebar
        currentRoute="notes"
        folders={dynamicFolders}
        tags={dynamicTags}
        tasksCount={tasks.length}
        totalDurationSeconds={totalDuration}
      />

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col bg-bg">
        {/* Top Header Bar */}
        <header className="h-18 px-7 border-b border-line flex items-center justify-between gap-5 bg-surface sticky top-0 z-30">
          {/* Universal Search Bar */}
          <div className="flex-1 max-w-160 relative">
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

          {/* Action Tools & User Profile */}
          <div className="flex items-center gap-3">
            <Link
              href="/chat"
              className="h-10 px-4 rounded-xl border border-line bg-surface text-ink text-caption font-medium hover:bg-surface-2 transition-colors flex items-center gap-2 no-underline"
            >
              <Icon name="chat" size={16} />
              <span>Ask Sada</span>
            </Link>

            <ThemeToggle />

            {/* User Profile Avatar Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowUserMenu((prev) => !prev)}
                className="w-10 h-10 rounded-full bg-surface-2 border border-line text-ink flex items-center justify-center font-display font-semibold text-caption cursor-pointer hover:border-muted transition-colors"
                aria-label="User account menu"
              >
                {user?.email ? user.email.slice(0, 2).toUpperCase() : 'U'}
              </button>

              {showUserMenu && (
                <div className="absolute end-0 top-12 w-56 rounded-xl bg-surface border border-line p-2 shadow-lg flex flex-col gap-1 z-50">
                  <div className="px-3 py-2 text-caption">
                    <p className="m-0 font-semibold truncate">{user?.user_metadata?.full_name || 'My Account'}</p>
                    <p className="m-0 text-micro text-muted truncate">{user?.email || 'Logged in'}</p>
                  </div>
                  <div className="h-px bg-line my-1" />
                  <button
                    type="button"
                    onClick={() => signOut()}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-caption text-rec hover:bg-surface-2 transition-colors cursor-pointer w-full text-start border-0 bg-transparent"
                  >
                    <Icon name="close" size={16} />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Dashboard Main Scrollable Area */}
        <main className="p-7 px-6 sm:px-10 pb-16 flex flex-col gap-7">
          {/* Hero Banner with Instant Audio Actions */}
          <HeroCard onUploadClick={handleUploadClick} isUploading={isUploading} />

          {/* Main Workspace Layout */}
          <div className="flex flex-col lg:flex-row gap-7 items-start">
            {/* Real Notes List */}
            <NoteList initialNotes={filteredNotes} />

            {/* Right Information Rail */}
            <aside className="w-full lg:w-85 shrink-0 flex flex-col gap-5">
              <WaitingOnYouCard tasks={tasks} />
              <AskSuggestionsCard recentTitle={notes[0]?.title} />
            </aside>
          </div>
        </main>
      </div>
    </div>
  );
}
