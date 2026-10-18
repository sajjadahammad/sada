'use client';

import React, { useState, useEffect } from 'react';
import { VoiceNote, TaskItem } from '@/lib/types';
import { NotesList } from '@/components/NotesList';
import { AudioPlayer } from '@/components/AudioPlayer';
import { VoiceRecorder } from '@/components/VoiceRecorder';
import { AgentChat } from '@/components/AgentChat';
import { TasksList } from '@/components/TasksList';
import { Radio, Sparkles, Activity, Layers, ShieldCheck, Cpu } from 'lucide-react';

export default function SadaWorkspace() {
  const [notes, setNotes] = useState<VoiceNote[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [selectedNote, setSelectedNote] = useState<VoiceNote | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch initial workspace state
  const loadWorkspace = async () => {
    try {
      const [notesRes, tasksRes] = await Promise.all([
        fetch('/api/notes'),
        fetch('/api/tasks')
      ]);
      const notesData = await notesRes.json();
      const tasksData = await tasksRes.json();

      if (notesData.notes) {
        setNotes(notesData.notes);
        if (!selectedNote && notesData.notes.length > 0) {
          setSelectedNote(notesData.notes[0]);
        }
      }
      if (tasksData.tasks) {
        setTasks(tasksData.tasks);
      }
    } catch (err) {
      console.error('Failed to load workspace data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, []);

  const handleNoteCreated = (newNote: VoiceNote) => {
    setNotes(prev => [newNote, ...prev]);
    setSelectedNote(newNote);
  };

  const handleToggleTaskStatus = async (taskId: string, currentStatus: TaskItem['status']) => {
    const nextStatus = currentStatus === 'completed' ? 'pending' : 'completed';
    try {
      const res = await fetch('/api/tasks', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: taskId, status: nextStatus })
      });
      if (res.ok) {
        setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: nextStatus } : t));
      }
    } catch (err) {
      console.error('Failed to update task:', err);
    }
  };

  const handleSelectNoteById = (noteId: string) => {
    const found = notes.find(n => n.id === noteId);
    if (found) setSelectedNote(found);
  };

  return (
    <div className="min-h-screen bg-[#080c14] text-slate-100 flex flex-col">
      {/* Top Navigation Bar */}
      <header className="h-16 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-500 flex items-center justify-center text-white shadow-lg shadow-indigo-600/30">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
                Sada
              </h1>
              <span className="font-arabic text-sm text-indigo-400 font-bold">صَدَى</span>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                Agent Testbed
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Arabic & English Voice Notes • K2 Horizon 375B • Jais ASR
            </p>
          </div>
        </div>

        {/* Model & System Status Badges */}
        <div className="flex items-center gap-2 text-xs">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300">
            <Cpu className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden md:inline font-mono">Model:</span>
            <span className="text-white font-semibold">K2-Horizon-375B</span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300">
            <Activity className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            <span className="font-semibold">Vercel AI SDK Active</span>
          </div>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <main className="flex-1 p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 max-w-[1900px] w-full mx-auto">
        {/* Left Column: Voice Notes & Recorder (3.5 cols) */}
        <div className="lg:col-span-3 flex flex-col gap-4 h-[calc(100vh-6.5rem)]">
          <div className="shrink-0">
            <VoiceRecorder onNoteCreated={handleNoteCreated} />
          </div>
          <div className="flex-1 min-h-0">
            <NotesList
              notes={notes}
              selectedNoteId={selectedNote?.id || null}
              onSelectNote={(note) => setSelectedNote(note)}
            />
          </div>
        </div>

        {/* Middle Column: Active Note Audio Player & Sada Agent Chat (5.5 cols) */}
        <div className="lg:col-span-6 flex flex-col gap-4 h-[calc(100vh-6.5rem)]">
          {selectedNote && (
            <div className="h-64 shrink-0">
              <AudioPlayer
                note={selectedNote}
                onSegmentClick={(seg) => console.log('Clicked segment:', seg)}
              />
            </div>
          )}
          <div className="flex-1 min-h-0">
            <AgentChat
              selectedNote={selectedNote}
              onSelectNoteById={handleSelectNoteById}
              onWorkspaceMutated={loadWorkspace}
            />
          </div>
        </div>

        {/* Right Column: Internal Tasks & Capability Specs (3 cols) */}
        <div className="lg:col-span-3 flex flex-col gap-4 h-[calc(100vh-6.5rem)]">
          <div className="flex-1 min-h-0">
            <TasksList
              tasks={tasks}
              onToggleStatus={handleToggleTaskStatus}
              onSelectNoteById={handleSelectNoteById}
            />
          </div>

          {/* Agent Capability Card */}
          <div className="shrink-0 p-4 rounded-2xl bg-slate-900/60 border border-slate-800 backdrop-blur-md">
            <div className="flex items-center gap-2 mb-2 text-xs font-bold text-slate-200">
              <ShieldCheck className="w-4 h-4 text-emerald-400" /> Grounded Agent Guarantees
            </div>
            <ul className="text-[11px] text-slate-400 space-y-1.5 list-disc list-inside">
              <li>Stateless multi-turn loop with IFM K2 Horizon</li>
              <li>Read tools execute freely; writes require approval</li>
              <li>Approval cards show diff & prevent silent mutations</li>
              <li>Verified note/segment citations clickable in UI</li>
              <li>Arabic RTL direction-aware rendering</li>
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}
