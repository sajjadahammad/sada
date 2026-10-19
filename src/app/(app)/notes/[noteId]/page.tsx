'use client';

import React, { useState, useEffect, useCallback, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { WorkspaceShell } from '@/components/layout/WorkspaceShell';
import { NoteHeader } from '@/features/transcript/NoteHeader';
import { AudioPlayer } from '@/features/transcript/AudioPlayer';
import { SegmentList } from '@/features/transcript/SegmentList';
import { SummaryCard } from '@/features/ai-panel/SummaryCard';
import { RequestedWorkList } from '@/features/ai-panel/RequestedWorkList';
import { Icon } from '@/components/icons/Icon';
import { TranscriptSegment } from '@/types/transcript';
import { RequestedWorkItem } from '@/types/task';
import { useNote, useTasks, useNotes } from '@/lib/swr';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

interface NoteDetailPageProps {
  params: Promise<{ noteId: string }>;
}

export default function NoteDetailPage({ params }: NoteDetailPageProps) {
  const resolvedParams = use(params);
  const noteId = resolvedParams?.noteId || '';
  const router = useRouter();

  const [noteTitle, setNoteTitle] = useState('Voice note');
  const [folder, setFolder] = useState('Recordings');
  const [lang, setLang] = useState('Arabic');
  const [duration, setDuration] = useState('0:00');
  const [totalSeconds, setTotalSeconds] = useState(1);
  const [tags, setTags] = useState<string[]>(['# voice-note']);
  const [recordedAt, setRecordedAt] = useState('');
  const [summary, setSummary] = useState('');
  const [segments, setSegments] = useState<TranscriptSegment[]>([]);
  const [requestedWork, setRequestedWork] = useState<RequestedWorkItem[]>([]);
  const [audioUrl, setAudioUrl] = useState<string | undefined>(`/api/audio/${noteId}`);

  // Playback sync
  const [activeSegmentIndex, setActiveSegmentIndex] = useState<number>(0);
  const [seekTime, setSeekTime] = useState<number | null>(null);

  // Task & summary saving
  const [isSavingSummary, setIsSavingSummary] = useState(false);
  const [isSummarySaved, setIsSummarySaved] = useState(false);
  const [isConvertingTasks, setIsConvertingTasks] = useState(false);
  const [isTasksConverted, setIsTasksConverted] = useState(false);

  // SWR cached note and tasks
  const { note: rawNote, mutate: mutateNote } = useNote(noteId);
  const { rawTasks, mutate: mutateTasks } = useTasks();
  const { mutate: mutateNotes } = useNotes();

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Populate note data from SWR cache
  useEffect(() => {
    if (!rawNote) return;
    const n = rawNote;
    if (n.title) setNoteTitle(n.title);
    if (n.folder) setFolder(n.folder);
    if (n.tags && Array.isArray(n.tags)) {
      setTags(n.tags.map((t: string) => (t.startsWith('#') ? t : `# ${t}`)));
    }
    if (n.summary) {
      setSummary(n.summary);
    } else if (n.text) {
      setSummary(n.text);
    }

    if (n.duration_seconds) {
      setTotalSeconds(n.duration_seconds);
      const m = Math.floor(n.duration_seconds / 60);
      const s = n.duration_seconds % 60;
      setDuration(`${m}:${s < 10 ? '0' : ''}${s}`);
    }

    if (n.created_at) {
      const d = new Date(n.created_at);
      setRecordedAt(
        `Recorded ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}, ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
      );
    }

    if (n.detected_language) {
      setLang(
        n.detected_language === 'ar' || n.detected_language === '[BH]' || n.detected_language === '[msa]'
          ? 'Arabic'
          : n.detected_language === 'en'
          ? 'English'
          : 'Arabic + English'
      );
    }

    setAudioUrl(`/api/audio/${noteId}`);

    // Segments from database
    if (Array.isArray(n.segments) && n.segments.length > 0) {
      setSegments(
        n.segments.map((seg: { start: number; end: number; text: string }) => {
          const mm = Math.floor((seg.start ?? 0) / 60);
          const ss = Math.floor((seg.start ?? 0) % 60);
          const isAr = /[\u0600-\u06FF]/.test(seg.text || '');
          return {
            time: `${mm}:${ss < 10 ? '0' : ''}${ss}`,
            text: seg.text || '',
            lang: isAr ? 'ar' : 'en',
          };
        })
      );
    } else if (n.text) {
      const isAr = /[\u0600-\u06FF]/.test(n.text);
      setSegments([
        {
          time: '0:00',
          text: n.text,
          lang: isAr ? 'ar' : 'en',
        },
      ]);
    } else {
      setSegments([]);
    }
  }, [rawNote, noteId]);

  // Populate tasks from SWR cache
  useEffect(() => {
    if (rawTasks && Array.isArray(rawTasks)) {
      const noteTasks = rawTasks.filter((t) => t.source_note_id === noteId);
      if (noteTasks.length > 0) {
        setRequestedWork(
          noteTasks.map((t) => ({
            id: t.id,
            title: t.title,
            at: t.source_excerpt || 'Voice note extraction',
            due: t.due_date ? `«${t.due_date}»` : 'Not specified',
            hasDue: !!t.due_date,
          }))
        );
      }
    }
  }, [rawTasks, noteId]);

  // Handle audio time updates to highlight active segment safely
  const handleTimeUpdate = useCallback(
    (seconds: number) => {
      if (segments.length === 0) return;
      const progress = seconds / (totalSeconds || 1);
      const computedIndex = Math.min(
        segments.length - 1,
        Math.floor(progress * segments.length)
      );
      setActiveSegmentIndex((prev) => (prev !== computedIndex ? computedIndex : prev));
    },
    [segments.length, totalSeconds]
  );

  // Handle clicking time in SegmentList to seek AudioPlayer
  const handlePlayFrom = useCallback((time: string) => {
    const parts = time.split(':');
    if (parts.length === 2) {
      const secs = parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
      setSeekTime(secs);
    }
  }, []);

  // Save summary to note in Supabase
  const handleSaveSummary = async () => {
    setIsSavingSummary(true);
    try {
      await fetch(`/api/notes/${noteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ summary }),
      });
      await mutateNote();
      setIsSummarySaved(true);
      setTimeout(() => setIsSummarySaved(false), 3000);
    } catch (err) {
      console.error('Failed to save summary:', err);
    } finally {
      setIsSavingSummary(false);
    }
  };

  // Convert requested work items to real tasks in Supabase
  const handleTurnIntoTasks = async () => {
    setIsConvertingTasks(true);
    try {
      const tasksToCreate = requestedWork.map((rw) => ({
        title: rw.title,
        due_date: rw.due ? rw.due.replace(/[«»]/g, '') : undefined,
        source_note_id: noteId,
        source_excerpt: rw.at,
      }));

      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tasks: tasksToCreate }),
      });

      if (res.ok) {
        setIsTasksConverted(true);
        await mutateTasks();
      }
    } catch (err) {
      console.error('Failed to convert tasks:', err);
    } finally {
      setIsConvertingTasks(false);
    }
  };

  // Export note transcript as downloadable file
  const handleExport = () => {
    const content = `TITLE: ${noteTitle}\nFOLDER: ${folder}\nDATE: ${recordedAt}\nDURATION: ${duration}\n\nSUMMARY:\n${summary}\n\nTRANSCRIPT:\n${segments
      .map((s) => `[${s.time}] (${s.lang.toUpperCase()}): ${s.text}`)
      .join('\n')}\n\nREQUESTED WORK:\n${requestedWork
      .map((rw, i) => `${i + 1}. ${rw.title} (Due: ${rw.due || 'Unspecified'})`)
      .join('\n')}`;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${noteTitle.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_transcript.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/notes/${noteId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        await mutateNotes();
        router.push('/notes');
      }
    } catch (err) {
      console.error('Failed to delete note:', err);
    } finally {
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  return (
    <WorkspaceShell
      currentRoute="notes"
      headerCenter={
        <Link
          href="/notes"
          className="inline-flex items-center gap-2 text-caption text-muted hover:text-ink transition-colors no-underline font-medium"
        >
          <Icon name="back" size={16} />
          <span>Back to all notes</span>
        </Link>
      }
    >
      <div className="w-full max-w-350 mx-auto box-border p-7 px-6 sm:px-10 pb-12 flex flex-col lg:flex-row gap-7 items-start">
        {/* Main Transcript Column */}
        <main className="flex-1 basis-150 min-w-0 flex flex-col gap-5">
          <NoteHeader
            title={noteTitle}
            folder={folder}
            lang={lang}
            duration={duration}
            tags={tags}
            recordedAt={recordedAt}
            onExport={handleExport}
            onDelete={() => setShowDeleteModal(true)}
          />
          <AudioPlayer
            totalSeconds={totalSeconds}
            initialSeconds={0}
            seekTime={seekTime}
            audioUrl={audioUrl || `/api/audio/${noteId}`}
            onTimeUpdate={handleTimeUpdate}
          />
          <SegmentList
            segments={segments}
            activeSegmentIndex={activeSegmentIndex}
            onPlayFrom={handlePlayFrom}
          />
        </main>

        {/* Right AI & Work Panel */}
        <aside className="w-full lg:w-85 shrink-0 flex flex-col gap-4.5">
          <SummaryCard
            summary={summary}
            isSaving={isSavingSummary}
            isSaved={isSummarySaved}
            onSave={handleSaveSummary}
          />
          <RequestedWorkList
            items={requestedWork}
            isConverting={isConvertingTasks}
            isConverted={isTasksConverted}
            onConvertToTasks={handleTurnIntoTasks}
          />

          {/* Ask About This Note Card */}
          <Link
            href={`/chat?noteId=${encodeURIComponent(noteId)}&q=${encodeURIComponent(
              `What are the client requirements and requested work from "${noteTitle}"?`
            )}`}
            className="flex items-center gap-3 p-4 px-4.5 rounded-card bg-surface-2 text-ink no-underline hover:border-line border border-transparent transition-all group"
          >
            <Icon name="chat" size={20} className="text-accent" />
            <span className="flex-1 text-caption font-medium">
              Ask about this note
            </span>
            <Icon
              name="forward"
              size={18}
              strokeWidth={2}
              className="group-hover:translate-x-0.5 transition-transform"
            />
          </Link>
        </aside>
      </div>

      <ConfirmDialog
        isOpen={showDeleteModal}
        title="Delete this note?"
        description="This voice note, transcript, and associated recording will be permanently deleted. This action cannot be undone."
        confirmLabel="Delete note"
        variant="danger"
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setShowDeleteModal(false)}
      />
    </WorkspaceShell>
  );
}
