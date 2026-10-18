'use client';

import React, { useState } from 'react';
import { PendingApproval } from '@/lib/types';
import { ShieldAlert, CheckCircle2, XCircle, Loader2, ArrowRight } from 'lucide-react';

interface ApprovalCardProps {
  approval: PendingApproval;
  onResolved: (approvalId: string, decision: 'approved' | 'rejected', result?: unknown) => void;
}

export function ApprovalCard({ approval, onResolved }: ApprovalCardProps) {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'pending' | 'approved' | 'rejected'>(approval.status);

  const handleDecision = async (decision: 'approved' | 'rejected') => {
    setLoading(true);
    try {
      const res = await fetch('/api/agent/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approvalId: approval.id, decision })
      });
      const data = await res.json();
      if (res.ok) {
        setStatus(decision);
        onResolved(approval.id, decision, data.result);
      } else {
        alert(data.error || 'Failed to process decision');
      }
    } catch (err) {
      console.error(err);
      alert('Error communicating with approval service');
    } finally {
      setLoading(false);
    }
  };

  const getToolTitle = () => {
    switch (approval.toolName) {
      case 'create_tasks':
        return 'Create Internal Workspace Tasks';
      case 'update_task':
        return 'Update Existing Task';
      case 'update_note_metadata':
        return 'Update Note Information';
      case 'save_summary':
        return 'Save Note Summary';
      default:
        return 'Execute Workspace Mutation';
    }
  };

  return (
    <div className={`my-3 p-4 rounded-xl border transition-all ${
      status === 'approved' 
        ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200' 
        : status === 'rejected'
        ? 'bg-rose-950/20 border-rose-500/30 text-rose-300'
        : 'bg-amber-950/30 border-amber-500/40 text-amber-100 shadow-lg shadow-amber-950/20'
    }`}>
      <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-white/10">
        <div className="flex items-center gap-2">
          {status === 'approved' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          ) : status === 'rejected' ? (
            <XCircle className="w-5 h-5 text-rose-400" />
          ) : (
            <ShieldAlert className="w-5 h-5 text-amber-400 animate-pulse" />
          )}
          <span className="font-semibold text-sm tracking-wide uppercase">
            {status === 'pending' ? 'Human Approval Required' : status === 'approved' ? 'Action Approved & Executed' : 'Action Rejected'}
          </span>
        </div>
        <span className="text-xs font-mono px-2 py-0.5 rounded bg-black/40 text-slate-300">
          {approval.toolName}
        </span>
      </div>

      <div className="text-sm font-medium mb-2 text-slate-200">
        {getToolTitle()}
      </div>

      <div className="text-xs text-slate-300 whitespace-pre-line font-mono bg-black/40 p-3 rounded-lg border border-white/5 mb-3 overflow-x-auto">
        {approval.description}
      </div>

      {status === 'pending' && (
        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            onClick={() => handleDecision('rejected')}
            disabled={loading}
            className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors disabled:opacity-50"
          >
            Reject Action
          </button>
          <button
            onClick={() => handleDecision('approved')}
            disabled={loading}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 shadow-md shadow-emerald-950/50 transition-all disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" />
            )}
            Approve & Execute
          </button>
        </div>
      )}

      {status === 'approved' && (
        <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
          <CheckCircle2 className="w-4 h-4" /> Changes have been committed to workspace.
        </div>
      )}

      {status === 'rejected' && (
        <div className="flex items-center gap-1.5 text-xs text-rose-400 font-medium">
          <XCircle className="w-4 h-4" /> Action was declined by user.
        </div>
      )}
    </div>
  );
}
