import { taskUpdatesSchema } from '@/lib/task-updates';
import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getUserId, isSafeId, unauthorized } from '@/lib/auth';
import { insertTasks, NewTask, saveSummary } from '@/lib/workspace';
import { logError } from '@/lib/log';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  try {
    const body = await req.json().catch(() => null);
    const { approvalId, decision } = body ?? {};

    if (!isSafeId(approvalId) || (decision !== 'approved' && decision !== 'rejected')) {
      return NextResponse.json({ error: 'Valid approvalId and decision (approved|rejected) required' }, { status: 400 });
    }

    const db = createAdminClient();

    // Claim the approval atomically: only the first decision on a pending row owned by this user wins,
    // so a double click or replay can never apply the same action twice.
    const { data: claimed, error: claimError } = await db
      .from('approvals')
      .update({ status: decision })
      .eq('id', approvalId)
      .eq('user_id', userId)
      .eq('status', 'pending')
      .select()
      .maybeSingle();

    if (claimError) throw new Error(claimError.message);
    if (!claimed) {
      return NextResponse.json({ error: 'Approval not found or already resolved' }, { status: 404 });
    }

    if (decision === 'rejected') {
      return NextResponse.json({ success: true, approval: { id: approvalId, status: 'rejected' } });
    }

    try {
      const approval = { id: approvalId, status: 'approved' };

      if (claimed.action_type === 'update_task') {
        const { taskId, updates, status } = claimed.payload ?? {};
        const parsed = taskUpdatesSchema.safeParse(updates ?? { status });
        if (!isSafeId(taskId) || !parsed.success) throw new Error('Invalid task update');
        const { data: task, error } = await db.from('tasks').update(parsed.data)
          .eq('id', taskId).eq('user_id', userId).select().maybeSingle();
        if (error) throw new Error(error.message);
        if (!task) {
          await db.from('approvals').update({ status: 'rejected' }).eq('id', approvalId).eq('user_id', userId);
          return NextResponse.json({ error: 'Task not found' }, { status: 404 });
        }
        return NextResponse.json({ success: true, approval, result: { task } });
      }

      if (claimed.action_type === 'save_summary') {
        const { noteId, summary } = claimed.payload ?? {};
        if (typeof noteId !== 'string' || typeof summary !== 'string' || !(await saveSummary(userId, noteId, summary))) {
          // The note was deleted since the proposal; retrying can never succeed.
          await db.from('approvals').update({ status: 'rejected' }).eq('id', approvalId).eq('user_id', userId);
          return NextResponse.json({ error: 'That note no longer exists, so the summary was not saved.' }, { status: 404 });
        }
        return NextResponse.json({ success: true, approval, result: { noteId } });
      }

      const proposed = Array.isArray(claimed.payload?.tasks) ? (claimed.payload.tasks as NewTask[]) : [];
      const tasks = await insertTasks(
        userId,
        proposed.filter((t) => typeof t?.title === 'string' && t.title.trim())
      );
      return NextResponse.json({ success: true, approval, result: { created_count: tasks.length, tasks } });
    } catch (applyErr) {
      // Let the user retry rather than leaving an approved-but-unapplied action.
      await db.from('approvals').update({ status: 'pending' }).eq('id', approvalId).eq('user_id', userId);
      throw applyErr;
    }
  } catch (err: unknown) {
    logError('approval-resolution', err);
    return NextResponse.json({ error: 'Could not apply the approval. Please try again.' }, { status: 500 });
  }
}
