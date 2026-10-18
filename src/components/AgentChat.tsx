'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, PendingApproval, VoiceNote, TaskItem } from '@/lib/types';
import { ApprovalCard } from './ApprovalCard';
import { Send, Bot, User, Sparkles, Wrench, CheckCircle, ExternalLink, Loader2, RefreshCw } from 'lucide-react';

interface AgentChatProps {
  selectedNote: VoiceNote | null;
  onSelectNoteById: (noteId: string) => void;
  onWorkspaceMutated: () => void;
}

export function AgentChat({ selectedNote, onSelectNoteById, onWorkspaceMutated }: AgentChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Hello! I am **Sada Agent**, powered by MBZUAI's **K2 Horizon 375B** via the Vercel AI SDK.\n\nI can search your Arabic & English voice notes, inspect timed audio segments, extract actionable requirements, and propose creating tasks with human approval.\n\nTry clicking one of the sample prompts below or ask any question!`,
      createdAt: new Date().toISOString()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async (customPrompt?: string) => {
    const textToSend = customPrompt || input;
    if (!textToSend.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: `usr_${Date.now()}`,
      role: 'user',
      content: textToSend.trim(),
      createdAt: new Date().toISOString()
    };

    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setInput('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/agent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newHistory.map(m => ({ role: m.role, content: m.content })),
          selectedNoteId: selectedNote?.id
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Agent execution failed');
      }

      const assistantMsg: ChatMessage = {
        id: `asst_${Date.now()}`,
        role: 'assistant',
        content: data.text || 'I have completed checking the workspace.',
        createdAt: new Date().toISOString(),
        toolCalls: data.toolCalls,
        pendingApprovals: data.approvals,
        citations: data.citations
      };

      setMessages(prev => [...prev, assistantMsg]);

      // If tools mutated or created approvals, notify parent
      if (data.approvals && data.approvals.length > 0) {
        onWorkspaceMutated();
      }
    } catch (err: unknown) {
      console.error(err);
      const msg = err instanceof Error ? err.message : 'Error talking to agent';
      setMessages(prev => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          content: `⚠️ **Agent Error**: ${msg}`,
          createdAt: new Date().toISOString()
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprovalResolved = (approvalId: string, decision: 'approved' | 'rejected', result?: unknown) => {
    onWorkspaceMutated();
    // Append feedback message to chat
    setMessages(prev => [
      ...prev,
      {
        id: `fb_${Date.now()}`,
        role: 'assistant',
        content: decision === 'approved'
          ? `✅ **Action Approved & Committed to Workspace!**\n\n${result ? '```json\n' + JSON.stringify(result, null, 2) + '\n```' : ''}`
          : `❌ **Action Rejected by User.** The workspace was left unchanged.`,
        createdAt: new Date().toISOString()
      }
    ]);
  };

  const quickPrompts = [
    { label: 'Check FinTech Briefing Deadlines', prompt: 'Check my notes about the FinTech dashboard and tell me what the client requested and when the deliverables are due.' },
    { label: 'استخراج المهام بالعربية', prompt: 'استخرج جميع المهام المطلوبة من مذكرة متطلبات العميل لمنصة التكنولوجيا المالية واقترح إنشاءها في قائمة المهام.' },
    { label: 'Compare Landing Page Feedback', prompt: 'Summarize the client feedback from the marketing landing page review and what changes were requested.' },
    { label: 'Create Tasks for Marketing', prompt: 'Extract actionable checklist items from note_en_02 and call create_tasks to propose them.' }
  ];

  return (
    <div className="flex flex-col h-full bg-slate-900/60 rounded-2xl border border-slate-800 p-4 backdrop-blur-md">
      {/* Chat Header */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white shadow-md shadow-indigo-600/30">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
              Sada Agent <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">K2-Horizon</span>
            </h2>
            <p className="text-[11px] text-slate-400">
              Vercel AI SDK • Grounded Tools • Human-in-the-Loop Approvals
            </p>
          </div>
        </div>

        {selectedNote && (
          <div className="hidden sm:flex items-center gap-1.5 text-xs bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800 text-slate-300 max-w-[200px] truncate">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="truncate">Context: {selectedNote.title}</span>
          </div>
        )}
      </div>

      {/* Messages List */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div key={msg.id} className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-white ${
                isUser ? 'bg-indigo-600' : 'bg-gradient-to-br from-violet-600 to-indigo-700'
              }`}>
                {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              <div className={`max-w-[85%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed ${
                isUser
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-950/40 rounded-tr-none'
                  : 'bg-slate-950/80 border border-slate-800 text-slate-200 rounded-tl-none shadow-inner'
              }`}>
                {/* Tool Executions Badge */}
                {!isUser && msg.toolCalls && msg.toolCalls.length > 0 && (
                  <div className="mb-3 space-y-1.5 pb-2 border-b border-white/10">
                    <div className="text-[10px] font-semibold text-indigo-400 uppercase tracking-wider flex items-center gap-1">
                      <Wrench className="w-3 h-3" /> Tools Executed by K2 Horizon:
                    </div>
                    {msg.toolCalls.map((tc) => (
                      <div key={tc.id} className="text-[11px] font-mono bg-slate-900/90 p-2 rounded-lg border border-slate-800 text-slate-300">
                        <div className="flex items-center justify-between text-indigo-300 font-semibold mb-0.5">
                          <span>⚙ {tc.toolName}</span>
                          <span className="text-[10px] text-emerald-400">✓ Done</span>
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          Args: {JSON.stringify(tc.args)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Message Text */}
                <div className="whitespace-pre-line">
                  {msg.content}
                </div>

                {/* Pending Approval Cards */}
                {!isUser && msg.pendingApprovals && msg.pendingApprovals.length > 0 && (
                  <div className="mt-3">
                    {msg.pendingApprovals.map((appr) => (
                      <ApprovalCard
                        key={appr.id}
                        approval={appr}
                        onResolved={handleApprovalResolved}
                      />
                    ))}
                  </div>
                )}

                {/* Clickable Citations */}
                {!isUser && msg.citations && msg.citations.length > 0 && (
                  <div className="mt-3 pt-2 border-t border-white/10 flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-semibold text-slate-400">Verified Sources:</span>
                    {msg.citations.map((cite) => (
                      <button
                        key={cite.noteId}
                        onClick={() => onSelectNoteById(cite.noteId)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/20 text-[10px] font-mono transition-colors"
                      >
                        <ExternalLink className="w-2.5 h-2.5" />
                        {cite.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex gap-3 items-center">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-700 flex items-center justify-center shrink-0 text-white">
              <Bot className="w-4 h-4" />
            </div>
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs text-slate-400">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
              <span>K2 Horizon is searching notes and generating response...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts Bar */}
      <div className="py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {quickPrompts.map((qp, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(qp.prompt)}
            disabled={isLoading}
            className="shrink-0 text-[11px] px-2.5 py-1 rounded-lg bg-slate-950/60 hover:bg-indigo-950/50 text-slate-300 hover:text-indigo-200 border border-slate-800 hover:border-indigo-500/30 transition-all disabled:opacity-50 flex items-center gap-1"
          >
            <Sparkles className="w-3 h-3 text-indigo-400" /> {qp.label}
          </button>
        ))}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex items-center gap-2 pt-2 border-t border-slate-800"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Sada Agent in Arabic or English (e.g. استخرج المهام من مذكرة العميل)..."
          disabled={isLoading}
          className="flex-1 bg-slate-950/80 border border-slate-800 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/30 transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
