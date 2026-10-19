'use client';

import React, { useState, useEffect } from 'react';
import { WorkspaceShell } from '@/components/layout/WorkspaceShell';
import { Icon } from '@/components/icons/Icon';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { useUser } from '@/lib/supabase/useUser';
import { createClient } from '@/lib/supabase/client';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { KhatamStar } from '@/components/brand/KhatamStar';
import { useConversations } from '@/lib/swr';
import { IFM_MODELS } from '@/lib/models';
import { useWorkspaceUIStore } from '@/lib/client-store';

export default function SettingsPage() {
  const { user, signOut } = useUser();
  const { conversations, mutate: mutateConversations } = useConversations();

  const selectedModel = useWorkspaceUIStore((s) => s.selectedModel);
  const setSelectedModel = useWorkspaceUIStore((s) => s.setSelectedModel);

  // Profile state
  const [fullName, setFullName] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  // Preference toggles
  const [autoExtractTasks, setAutoExtractTasks] = useState(true);
  const [losslessAudio, setLosslessAudio] = useState(true);
  const [bilingualAi, setBilingualAi] = useState(true);

  // Clear conversations dialog
  const [showClearConvos, setShowClearConvos] = useState(false);
  const [isClearingConvos, setIsClearingConvos] = useState(false);
  const [clearedSuccess, setClearedSuccess] = useState(false);

  // MCP connection info (origin is only known in the browser)
  const [mcpUrl, setMcpUrl] = useState('/api/mcp');
  const [mcpCopied, setMcpCopied] = useState(false);
  useEffect(() => setMcpUrl(`${window.location.origin}/api/mcp`), []);
  const mcpConfig = JSON.stringify({ mcpServers: { sada: { url: mcpUrl } } }, null, 2);

  const handleCopyMcp = async () => {
    try {
      await navigator.clipboard.writeText(mcpConfig);
      setMcpCopied(true);
      setTimeout(() => setMcpCopied(false), 2000);
    } catch {}
  };

  useEffect(() => {
    if (user?.user_metadata?.full_name) {
      setFullName(user.user_metadata.full_name);
    } else if (user?.email) {
      setFullName(user.email.split('@')[0]);
    }
  }, [user]);

  // Load preferences from localStorage
  useEffect(() => {
    try {
      const savedAuto = localStorage.getItem('sada_pref_auto_extract');
      if (savedAuto !== null) setAutoExtractTasks(savedAuto === 'true');

      const savedLossless = localStorage.getItem('sada_pref_lossless');
      if (savedLossless !== null) setLosslessAudio(savedLossless === 'true');

      const savedBilingual = localStorage.getItem('sada_pref_bilingual');
      if (savedBilingual !== null) setBilingualAi(savedBilingual === 'true');
    } catch {
      // ignore
    }
  }, []);

  const handleToggleAutoExtract = (val: boolean) => {
    setAutoExtractTasks(val);
    try {
      localStorage.setItem('sada_pref_auto_extract', String(val));
    } catch {}
  };

  const handleToggleLossless = (val: boolean) => {
    setLosslessAudio(val);
    try {
      localStorage.setItem('sada_pref_lossless', String(val));
    } catch {}
  };

  const handleToggleBilingual = (val: boolean) => {
    setBilingualAi(val);
    try {
      localStorage.setItem('sada_pref_bilingual', String(val));
    } catch {}
  };

  // Save profile name
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingProfile) return;
    setIsSavingProfile(true);
    setProfileSaved(false);

    try {
      const supabase = createClient();
      await supabase.auth.updateUser({
        data: { full_name: fullName.trim() },
      });
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 3000);
    } catch (err) {
      console.error('Failed to update profile:', err);
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Clear all conversations
  const handleClearConversations = async () => {
    setIsClearingConvos(true);
    try {
      // Delete all user conversations
      for (const c of conversations) {
        await fetch(`/api/conversations/${c.id}`, { method: 'DELETE' });
      }
      await mutateConversations();
      setClearedSuccess(true);
      setTimeout(() => setClearedSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to clear conversations:', err);
    } finally {
      setIsClearingConvos(false);
      setShowClearConvos(false);
    }
  };

  return (
    <WorkspaceShell
      currentRoute="settings"
      headerCenter={
        <div className="flex items-center gap-2.5">
          <Icon name="settings" size={18} className="text-accent" />
          <span className="font-display font-semibold text-headline text-ink">Settings & Preferences</span>
        </div>
      }
    >
      <main className="w-full max-w-3xl mx-auto box-border p-7 px-6 sm:px-10 pb-16 flex flex-col gap-8">
        {/* Page Title */}
        <div className="flex flex-col gap-1 border-b border-line pb-5">
          <h1 className="m-0 font-display font-semibold text-title-lg">
            Settings & Preferences
          </h1>
          <p className="m-0 text-caption text-muted">
            Manage your profile, audio recording defaults, and AI transcription engine.
          </p>
        </div>

        {/* Profile Card */}
        <section className="p-6 rounded-2xl bg-surface border border-line flex flex-col gap-5 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent-soft text-accent-text flex items-center justify-center font-display font-bold text-headline">
              {user?.email ? user.email[0].toUpperCase() : 'S'}
            </div>
            <div className="flex flex-col">
              <h2 className="m-0 font-display font-semibold text-title-sm">
                Account & Profile
              </h2>
              <span className="text-micro text-muted">Personal workspace details</span>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-caption font-medium text-ink">Display Name</span>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your Name"
                  className="h-11 px-3.5 rounded-xl border border-line bg-surface-2 text-ink text-body focus:border-accent outline-none transition-colors"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-caption font-medium text-ink">Email Address</span>
                <input
                  type="email"
                  disabled
                  value={user?.email || 'demo@sada.studio'}
                  className="h-11 px-3.5 rounded-xl border border-line bg-surface-2/40 text-muted text-body cursor-not-allowed outline-none"
                />
              </label>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="text-caption text-accent-text font-medium">
                {profileSaved && 'Changes saved successfully!'}
              </div>

              <button
                type="submit"
                disabled={isSavingProfile}
                className="h-10.5 px-5 rounded-xl bg-accent text-accent-ink text-caption font-semibold cursor-pointer border-0 hover:opacity-90 transition-opacity shadow-xs flex items-center gap-2"
              >
                {isSavingProfile && (
                  <span className="animate-spin-slow">
                    <KhatamStar size={16} strokeWidth={2.2} />
                  </span>
                )}
                <span>Save Profile</span>
              </button>
            </div>
          </form>
        </section>

        {/* AI & Transcription Preferences */}
        <section className="p-6 rounded-2xl bg-surface border border-line flex flex-col gap-5 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gold-soft text-gold flex items-center justify-center">
              <Icon name="mic" size={20} strokeWidth={2} />
            </div>
            <div className="flex flex-col">
              <h2 className="m-0 font-display font-semibold text-title-sm">
                AI & Transcription Engine
              </h2>
              <span className="text-micro text-muted">Configure how voice recordings are processed</span>
            </div>
          </div>

          <div className="flex flex-col gap-4 divide-y divide-line">
            {/* Auto extract tasks */}
            <div className="flex items-center justify-between pt-3 first:pt-0">
              <div className="flex flex-col gap-0.5 max-w-md">
                <span className="text-caption font-medium text-ink">
                  Automatic Action Item Extraction
                </span>
                <span className="text-micro text-muted">
                  Automatically parse audio transcripts into actionable tasks and due dates.
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={autoExtractTasks}
                onClick={() => handleToggleAutoExtract(!autoExtractTasks)}
                className={`relative w-12 h-6.5 rounded-full transition-colors cursor-pointer border-0 p-0.5 ${
                  autoExtractTasks ? 'bg-accent' : 'bg-line'
                }`}
              >
                <span
                  className={`block w-5.5 h-5.5 rounded-full bg-surface shadow-xs transition-transform ${
                    autoExtractTasks ? 'translate-x-5.5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Bilingual AI dialect analysis */}
            <div className="flex items-center justify-between pt-3">
              <div className="flex flex-col gap-0.5 max-w-md">
                <span className="text-caption font-medium text-ink">
                  Bilingual Gulf & Khaleeji Dialect Processing
                </span>
                <span className="text-micro text-muted">
                  Optimized for mixed Arabic/English client conversations and technical terms.
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={bilingualAi}
                onClick={() => handleToggleBilingual(!bilingualAi)}
                className={`relative w-12 h-6.5 rounded-full transition-colors cursor-pointer border-0 p-0.5 ${
                  bilingualAi ? 'bg-accent' : 'bg-line'
                }`}
              >
                <span
                  className={`block w-5.5 h-5.5 rounded-full bg-surface shadow-xs transition-transform ${
                    bilingualAi ? 'translate-x-5.5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Lossless audio */}
            <div className="flex items-center justify-between pt-3">
              <div className="flex flex-col gap-0.5 max-w-md">
                <span className="text-caption font-medium text-ink">
                  Lossless Opus Audio Streaming
                </span>
                <span className="text-micro text-muted">
                  Stream high fidelity client voice recordings directly from cloud storage.
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={losslessAudio}
                onClick={() => handleToggleLossless(!losslessAudio)}
                className={`relative w-12 h-6.5 rounded-full transition-colors cursor-pointer border-0 p-0.5 ${
                  losslessAudio ? 'bg-accent' : 'bg-line'
                }`}
              >
                <span
                  className={`block w-5.5 h-5.5 rounded-full bg-surface shadow-xs transition-transform ${
                    losslessAudio ? 'translate-x-5.5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Primary IFM LLM Model Selection */}
            <div className="flex flex-col gap-3 pt-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-caption font-medium text-ink">
                  Default IFM Reasoning LLM (Live API)
                </span>
                <span className="text-micro text-muted">
                  Select the MBZUAI foundation model used for chat reasoning, multi-step search, and action planning. Served via <code>api.ifm.ai</code>.
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {IFM_MODELS.map((model) => {
                  const isSelected = model.id === selectedModel;
                  return (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() => setSelectedModel(model.id)}
                      className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col gap-2 ${
                        isSelected
                          ? 'border-accent bg-accent-soft/25 ring-2 ring-accent/20 text-ink shadow-xs'
                          : 'border-line bg-surface-2/40 hover:bg-surface-2 text-ink hover:border-muted/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div
                            className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${
                              isSelected
                                ? 'border-accent bg-accent text-accent-ink'
                                : 'border-line bg-surface'
                            }`}
                          >
                            {isSelected && <Icon name="check" size={10} strokeWidth={3} />}
                          </div>
                          <span className="text-caption font-semibold">{model.name}</span>
                        </div>
                        <span
                          className={`text-[10px] font-medium px-2 py-0.5 rounded-md ${
                            model.badgeColor || 'bg-surface-2 text-muted'
                          }`}
                        >
                          {model.tag}
                        </span>
                      </div>

                      <p className="m-0 text-micro text-muted leading-relaxed pl-6">
                        {model.description}
                      </p>

                      <div className="pl-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-muted font-mono">
                        <span>{model.architecture}</span>
                        <span>·</span>
                        <span>{model.parameters}</span>
                        <span>·</span>
                        <span className="text-accent-text font-medium">{model.contextWindow} context</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* MCP Server */}
        <section className="p-6 rounded-2xl bg-surface border border-line flex flex-col gap-5 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent-soft text-accent-text flex items-center justify-center">
              <Icon name="cpu" size={20} strokeWidth={2} />
            </div>
            <div className="flex flex-col">
              <h2 className="m-0 font-display font-semibold text-title-sm">
                MCP Server
              </h2>
              <span className="text-micro text-muted">
                Connect Claude, Cursor, or any MCP client to your notes and tasks
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <span className="text-caption font-medium text-ink">Add this to your MCP client config</span>
            <pre className="m-0 p-3.5 rounded-xl border border-line bg-surface-2 text-micro font-mono text-ink overflow-x-auto" dir="ltr">
              {mcpConfig}
            </pre>
            <div className="flex items-center justify-between gap-3">
              <span className="text-micro text-muted">
                Legacy SSE transport: <code>{mcpUrl}/sse</code>
              </span>
              <button
                type="button"
                onClick={handleCopyMcp}
                className="h-10 px-4 rounded-xl border border-line bg-surface text-ink text-caption font-semibold hover:bg-surface-2 transition-colors cursor-pointer shrink-0"
              >
                {mcpCopied ? 'Copied!' : 'Copy config'}
              </button>
            </div>
          </div>
        </section>

        {/* Appearance Section */}
        <section className="p-6 rounded-2xl bg-surface border border-line flex flex-col gap-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-surface-2 text-ink flex items-center justify-center">
                <Icon name="sun" size={20} strokeWidth={2} />
              </div>
              <div className="flex flex-col">
                <h2 className="m-0 font-display font-semibold text-title-sm">
                  Appearance & Theme
                </h2>
                <span className="text-micro text-muted">Light or dark studio aesthetic</span>
              </div>
            </div>

            <ThemeToggle />
          </div>
        </section>

        {/* Danger Zone */}
        <section className="p-6 rounded-2xl bg-surface border border-red/20 flex flex-col gap-5 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-soft text-red flex items-center justify-center">
              <Icon name="delete" size={20} strokeWidth={2} />
            </div>
            <div className="flex flex-col">
              <h2 className="m-0 font-display font-semibold text-title-sm text-red">
                Danger Zone
              </h2>
              <span className="text-micro text-muted">Irreversible workspace cleanup actions</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-2">
            <div className="flex flex-col gap-0.5">
              <span className="text-caption font-medium text-ink">
                Clear Chat Conversations History
              </span>
              <span className="text-micro text-muted">
                Permanently delete all conversation threads ({conversations.length} currently saved).
              </span>
              {clearedSuccess && (
                <span className="text-micro text-accent-text font-medium">
                  All conversations cleared!
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={conversations.length === 0 || isClearingConvos}
              onClick={() => setShowClearConvos(true)}
              className="h-10 px-4 rounded-xl border border-red/40 bg-transparent text-red text-caption font-semibold hover:bg-red-soft/40 transition-colors cursor-pointer disabled:opacity-40"
            >
              Clear conversations
            </button>
          </div>

          <div className="h-px bg-line" />

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex flex-col gap-0.5">
              <span className="text-caption font-medium text-ink">
                Sign Out of Workspace
              </span>
              <span className="text-micro text-muted">
                End current active session on this device.
              </span>
            </div>

            <button
              type="button"
              onClick={() => signOut()}
              className="h-10 px-4 rounded-xl border border-line bg-surface text-ink text-caption font-semibold hover:bg-surface-2 transition-colors cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </section>
      </main>

      {/* Clear Conversations Shadcn Dialog */}
      <ConfirmDialog
        isOpen={showClearConvos}
        title="Clear all chat conversations?"
        description="All chat sessions, assistant replies, and reasoning traces will be permanently deleted. Your voice notes and extracted tasks will remain untouched."
        confirmLabel="Clear conversations"
        variant="danger"
        loading={isClearingConvos}
        onConfirm={handleClearConversations}
        onCancel={() => setShowClearConvos(false)}
      />
    </WorkspaceShell>
  );
}
