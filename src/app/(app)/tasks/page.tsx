'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { WorkspaceShell } from '@/components/layout/WorkspaceShell';
import { Icon } from '@/components/icons/Icon';
import { useTasks } from '@/lib/swr';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { PromptDialog } from '@/components/ui/PromptDialog';

export default function TasksPage() {
  const { tasks, rawTasks, isLoading, mutate: mutateTasks } = useTasks();

  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [search, setSearch] = useState('');

  // Dialogs
  const [showAddModal, setShowAddModal] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<{ id: string; title: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Quick inline add
  const [quickTitle, setQuickTitle] = useState('');
  const [isQuickAdding, setIsQuickAdding] = useState(false);

  // Add task handler
  const handleAddTask = async (title: string) => {
    if (!title.trim()) return;
    setIsAdding(true);
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          status: 'pending',
        }),
      });
      if (res.ok) {
        await mutateTasks();
        setShowAddModal(false);
      }
    } catch (err) {
      console.error('Failed to create task:', err);
    } finally {
      setIsAdding(false);
    }
  };

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim() || isQuickAdding) return;
    setIsQuickAdding(true);
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: quickTitle.trim(),
          status: 'pending',
        }),
      });
      if (res.ok) {
        setQuickTitle('');
        await mutateTasks();
      }
    } catch (err) {
      console.error('Failed to create task:', err);
    } finally {
      setIsQuickAdding(false);
    }
  };

  // Toggle task status
  const handleToggleTask = async (taskId: string, currentStatus?: string) => {
    const newStatus = currentStatus === 'completed' ? 'pending' : 'completed';
    try {
      await fetch('/api/tasks', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: taskId, status: newStatus }),
      });
      mutateTasks();
    } catch (err) {
      console.error('Failed to update task:', err);
    }
  };

  // Delete task
  const handleConfirmDelete = async () => {
    if (!taskToDelete) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/tasks?id=${taskToDelete.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        await mutateTasks();
      }
    } catch (err) {
      console.error('Failed to delete task:', err);
    } finally {
      setIsDeleting(false);
      setTaskToDelete(null);
    }
  };

  // Filter tasks
  const filteredTasks = rawTasks.filter((t) => {
    const matchesFilter =
      filter === 'all'
        ? true
        : filter === 'completed'
        ? t.status === 'completed'
        : t.status !== 'completed';

    const matchesSearch =
      !search.trim() ||
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      (t.source_excerpt && t.source_excerpt.toLowerCase().includes(search.toLowerCase()));

    return matchesFilter && matchesSearch;
  });

  const pendingCount = rawTasks.filter((t) => t.status !== 'completed').length;
  const completedCount = rawTasks.filter((t) => t.status === 'completed').length;

  return (
    <WorkspaceShell
      currentRoute="tasks"
      headerCenter={
        <div className="flex items-center gap-2.5">
          <Icon name="tasks" size={18} className="text-accent" />
          <span className="font-display font-semibold text-headline text-ink">Action Items & Tasks</span>
        </div>
      }
    >
      <main className="w-full max-w-4xl mx-auto box-border p-7 px-6 sm:px-10 pb-16 flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="m-0 font-display font-semibold text-title-lg">
              Action Items & Tasks
            </h1>
            <p className="m-0 text-caption text-muted">
              Extracted from voice recordings and client conversations.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 h-11 px-4.5 rounded-xl text-body font-semibold bg-accent text-accent-ink hover:opacity-95 shadow-xs transition-opacity cursor-pointer border-0"
          >
            <Icon name="plus" size={18} strokeWidth={2.2} />
            <span>New task</span>
          </button>
        </div>

        {/* Quick Add Bar */}
        <form
          onSubmit={handleQuickAdd}
          className="flex items-center gap-2.5 p-2 ps-4 rounded-xl border border-line bg-surface shadow-xs focus-within:border-accent transition-colors"
        >
          <Icon name="check" size={18} className="text-muted shrink-0" />
          <input
            type="text"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder="Add an action item or todo… اضف مهمة جديدة"
            className="flex-1 min-w-0 border-0 bg-transparent text-body text-ink placeholder:text-muted outline-none"
          />
          <button
            type="submit"
            disabled={!quickTitle.trim() || isQuickAdding}
            className="h-9 px-4 rounded-lg bg-accent text-accent-ink text-caption font-semibold cursor-pointer border-0 disabled:opacity-50 hover:opacity-90 transition-opacity shrink-0"
          >
            {isQuickAdding ? 'Adding…' : 'Add'}
          </button>
        </form>

        {/* Filters and Stats */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          {/* Segmented Filter Control */}
          <div className="flex gap-1 p-1 rounded-xl bg-surface-2">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`h-9 px-4 rounded-lg text-caption font-medium border-0 cursor-pointer transition-all ${
                filter === 'all'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'bg-transparent text-muted hover:text-ink'
              }`}
            >
              All ({rawTasks.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('pending')}
              className={`h-9 px-4 rounded-lg text-caption font-medium border-0 cursor-pointer transition-all ${
                filter === 'pending'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'bg-transparent text-muted hover:text-ink'
              }`}
            >
              Pending ({pendingCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter('completed')}
              className={`h-9 px-4 rounded-lg text-caption font-medium border-0 cursor-pointer transition-all ${
                filter === 'completed'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'bg-transparent text-muted hover:text-ink'
              }`}
            >
              Completed ({completedCount})
            </button>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-64">
            <Icon
              name="search"
              size={16}
              className="absolute start-3 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks…"
              className="w-full h-10 ps-9 pe-3 rounded-xl border border-line bg-surface text-caption text-ink placeholder:text-muted outline-none focus:border-accent transition-colors"
            />
          </div>
        </div>

        {/* Task List */}
        {isLoading && rawTasks.length === 0 ? (
          <div className="py-16 text-center text-muted font-display text-caption">
            Loading tasks…
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="py-16 px-6 rounded-2xl bg-surface border border-line flex flex-col items-center justify-center text-center gap-2">
            <div className="w-12 h-12 rounded-full bg-accent-soft text-accent-text flex items-center justify-center mb-1">
              <Icon name="check" size={24} strokeWidth={2.4} />
            </div>
            <h3 className="m-0 font-display font-semibold text-headline">
              {filter === 'completed'
                ? 'No completed tasks yet'
                : filter === 'pending'
                ? 'All caught up!'
                : 'No tasks found'}
            </h3>
            <p className="m-0 text-caption text-muted max-w-sm">
              {filter === 'completed'
                ? 'Mark items done to view them in your completed archive.'
                : 'Extract action items from voice notes or type a new task above.'}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {filteredTasks.map((t) => {
              const isDone = t.status === 'completed';
              return (
                <div
                  key={t.id}
                  className={`group flex items-start gap-3.5 p-4 rounded-xl border transition-all ${
                    isDone
                      ? 'bg-surface/50 border-line/60 opacity-70'
                      : 'bg-surface border-line hover:border-muted/60 shadow-xs'
                  }`}
                >
                  {/* Checkbox Button */}
                  <button
                    type="button"
                    aria-label={isDone ? 'Mark pending' : 'Mark completed'}
                    onClick={() => handleToggleTask(t.id, t.status)}
                    className={`shrink-0 w-6 h-6 mt-0.5 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                      isDone
                        ? 'bg-accent border-accent text-accent-ink'
                        : 'border-muted hover:border-ink bg-transparent text-transparent'
                    }`}
                  >
                    <Icon name="check" size={13} strokeWidth={3} />
                  </button>

                  {/* Task Content */}
                  <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                    <div
                      dir="auto"
                      className={`text-body font-medium leading-relaxed transition-all ${
                        isDone ? 'line-through text-muted' : 'text-ink'
                      }`}
                    >
                      {t.title}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 text-micro text-muted">
                      {t.due_date && (
                        <span className="flex items-center gap-1 text-gold font-medium">
                          <Icon name="tasks" size={12} />
                          <span>Due {t.due_date}</span>
                        </span>
                      )}

                      {t.source_note_id ? (
                        <Link
                          href={`/notes/${t.source_note_id}`}
                          className="flex items-center gap-1 text-accent-text hover:underline no-underline"
                        >
                          <Icon name="notes" size={12} />
                          <span>View voice note</span>
                        </Link>
                      ) : (
                        <span>Manual task</span>
                      )}

                      {t.source_excerpt && (
                        <span className="truncate max-w-xs italic text-muted/80">
                          &quot;{t.source_excerpt}&quot;
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Delete Button */}
                  <button
                    type="button"
                    aria-label={`Delete "${t.title}"`}
                    onClick={() => setTaskToDelete({ id: t.id, title: t.title })}
                    className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-red hover:bg-red-soft/40 transition-colors border-0 bg-transparent cursor-pointer opacity-70 group-hover:opacity-100"
                  >
                    <Icon name="delete" size={16} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Shadcn Add Task Dialog */}
      <PromptDialog
        isOpen={showAddModal}
        title="Create new action item"
        description="Add a task to your workspace. You can link it to client deliverables or keep track of your team's todos."
        placeholder="e.g. Follow up on branding guidelines"
        confirmLabel="Add task"
        loading={isAdding}
        onConfirm={handleAddTask}
        onCancel={() => setShowAddModal(false)}
      />

      {/* Shadcn Delete Confirm Dialog */}
      <ConfirmDialog
        isOpen={!!taskToDelete}
        title="Delete this task?"
        description={`"${taskToDelete?.title || 'This task'}" will be removed from your workspace.`}
        confirmLabel="Delete task"
        variant="danger"
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setTaskToDelete(null)}
      />
    </WorkspaceShell>
  );
}
