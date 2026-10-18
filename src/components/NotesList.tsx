'use client';

import React, { useState } from 'react';
import { VoiceNote } from '@/lib/types';
import { Search, Folder, Tag, Mic, Clock, FileAudio } from 'lucide-react';

interface NotesListProps {
  notes: VoiceNote[];
  selectedNoteId: string | null;
  onSelectNote: (note: VoiceNote) => void;
}

export function NotesList({ notes, selectedNoteId, onSelectNote }: NotesListProps) {
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'ar' | 'en'>('all');

  const filteredNotes = notes.filter(n => {
    const matchesSearch =
      n.title.toLowerCase().includes(search.toLowerCase()) ||
      n.text.toLowerCase().includes(search.toLowerCase()) ||
      n.tags.some(t => t.toLowerCase().includes(search.toLowerCase()));
    const matchesLang = activeFilter === 'all' || n.detected_language === activeFilter;
    return matchesSearch && matchesLang;
  });

  const formatDuration = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/60 rounded-2xl border border-slate-800 p-4 backdrop-blur-md">
      {/* Title & Filter bar */}
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
          <FileAudio className="w-4 h-4 text-indigo-400" /> Voice Notes ({notes.length})
        </h2>
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
          <button
            onClick={() => setActiveFilter('all')}
            className={`px-2 py-0.5 rounded-md font-medium transition-colors ${
              activeFilter === 'all' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setActiveFilter('ar')}
            className={`px-2 py-0.5 rounded-md font-medium transition-colors ${
              activeFilter === 'ar' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            عربي
          </button>
          <button
            onClick={() => setActiveFilter('en')}
            className={`px-2 py-0.5 rounded-md font-medium transition-colors ${
              activeFilter === 'en' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            EN
          </button>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative mb-3">
        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search notes in Arabic or English..."
          className="w-full pl-9 pr-3 py-2 bg-slate-950/80 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
        />
      </div>

      {/* Notes List */}
      <div className="flex-1 overflow-y-auto space-y-2 pr-1">
        {filteredNotes.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-500">
            No matching voice notes found.
          </div>
        ) : (
          filteredNotes.map((note) => {
            const isSelected = selectedNoteId === note.id;
            const isAr = note.detected_language === 'ar';
            return (
              <div
                key={note.id}
                onClick={() => onSelectNote(note)}
                className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-gradient-to-r from-indigo-950/50 to-slate-900/80 border-indigo-500/60 shadow-md shadow-indigo-950/30'
                    : 'bg-slate-950/40 border-slate-800/60 hover:bg-slate-800/40 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    isAr ? 'bg-emerald-500/20 text-emerald-300' : 'bg-blue-500/20 text-blue-300'
                  }`}>
                    {isAr ? 'AR' : 'EN'}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {formatDuration(note.duration_seconds)}
                  </span>
                </div>

                <h3 className={`text-xs font-semibold text-slate-100 line-clamp-1 mb-1 ${isAr ? 'font-arabic text-right' : ''}`}>
                  {note.title}
                </h3>

                <p className={`text-[11px] text-slate-400 line-clamp-2 leading-relaxed mb-2 ${isAr ? 'font-arabic text-right' : ''}`}>
                  {note.text}
                </p>

                <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-white/5">
                  <span className="flex items-center gap-1 truncate max-w-[120px]">
                    <Folder className="w-3 h-3 text-slate-400" /> {note.folder}
                  </span>
                  <div className="flex items-center gap-1">
                    {note.tags.slice(0, 2).map(tag => (
                      <span key={tag} className="px-1.5 py-0.2 rounded bg-slate-800/80 text-slate-400 font-mono">
                        #{tag}
                      </span>
                    ))}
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
