import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { approvalId, decision } = await req.json();

    if (!approvalId || !decision || !['approved', 'rejected'].includes(decision)) {
      return NextResponse.json({ error: 'Valid approvalId and decision (approved|rejected) required' }, { status: 400 });
    }

    const resolution = store.resolveApproval(approvalId, decision);
    if (!resolution) {
      return NextResponse.json({ error: 'Approval not found or already resolved' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      approval: resolution.approval,
      result: resolution.result,
      tasks: store.getTasks(),
      notes: store.getNotes(),
    });
  } catch (err: unknown) {
    console.error('Approval resolution error:', err);
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
