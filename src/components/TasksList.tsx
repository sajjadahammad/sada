'use client';

import React from 'react';
import { TaskItem } from '@/lib/types';
import { CheckSquare, Square, Calendar, Link2, CheckCircle2 } from 'lucide-react';

interface TasksListProps {
  tasks: TaskItem[];
  onToggleStatus: (taskId: string, currentStatus: TaskItem['status']) => void;
  onSelectNoteById?: (noteId: string) => void;
}

export function TasksList({ tasks, onToggleStatus, onSelectNoteById }: TasksListProps) {
  const completedCount = tasks.filter(t => t.status === 'completed').length;

  return (
    <div className="flex flex-col h-full bg-slate-900/60 rounded-2xl border border-slate-800 p-4 backdrop-blur-md">
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
        <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Internal Tasks
        </h2>
        <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
          {completedCount} / {tasks.length} done
        </span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 pr-1">
        {tasks.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-500">
            No tasks created yet. Ask the agent to extract and create tasks from your voice notes!
          </div>
        ) : (
          tasks.map((task) => {
            const isCompleted = task.status === 'completed';
            return (
              <div
                key={task.id}
                className={`p-3 rounded-xl border transition-all ${
                  isCompleted
                    ? 'bg-slate-950/20 border-slate-800/40 opacity-70'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <button
                    onClick={() => onToggleStatus(task.id, task.status)}
                    className="mt-0.5 text-slate-400 hover:text-emerald-400 transition-colors"
                  >
                    {isCompleted ? (
                      <CheckSquare className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>

                  <div className="flex-1">
                    <p className={`text-xs font-medium text-slate-200 leading-snug ${
                      isCompleted ? 'line-through text-slate-500' : ''
                    }`}>
                      {task.title}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 mt-2 text-[10px] text-slate-400">
                      {task.due_date && (
                        <span className="flex items-center gap-1 font-mono text-amber-300/80 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                          <Calendar className="w-3 h-3" /> Due {task.due_date}
                        </span>
                      )}

                      {task.source_note_id && (
                        <button
                          onClick={() => onSelectNoteById && onSelectNoteById(task.source_note_id!)}
                          className="flex items-center gap-1 text-indigo-400 hover:text-indigo-300 hover:underline"
                        >
                          <Link2 className="w-3 h-3" /> {task.source_note_id}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
