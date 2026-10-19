'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { IFM_MODELS, ModelOption } from '@/lib/models';
import { useWorkspaceUIStore } from '@/lib/client-store';
import { Icon } from '@/components/icons/Icon';
import { KhatamStar } from '@/components/brand/KhatamStar';

export interface ModelSelectorProps {
  className?: string;
  align?: 'left' | 'right';
}

export function ModelSelector({ className = '', align = 'right' }: ModelSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedModelId = useWorkspaceUIStore((s) => s.selectedModel);
  const setSelectedModel = useWorkspaceUIStore((s) => s.setSelectedModel);

  const currentModel =
    IFM_MODELS.find((m) => m.id === selectedModelId) || IFM_MODELS[0];

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    } else {
      setSearchQuery('');
    }
  }, [isOpen]);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (model: ModelOption) => {
    setSelectedModel(model.id);
    setIsOpen(false);
  };

  const filteredModels = useMemo(() => {
    if (!searchQuery.trim()) return IFM_MODELS;
    const q = searchQuery.toLowerCase().trim();
    return IFM_MODELS.filter((m) => {
      return (
        m.name.toLowerCase().includes(q) ||
        m.shortName.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.parameters.toLowerCase().includes(q) ||
        m.architecture.toLowerCase().includes(q) ||
        m.tag.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q)
      );
    });
  }, [searchQuery]);

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      {/* Model trigger button */}
      <button
        type="button"
        id="model-selector-button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 h-10.5 px-3 rounded-xl border transition-all cursor-pointer shadow-xs select-none ${
          isOpen
            ? 'border-accent bg-surface-2 text-ink ring-2 ring-accent/20'
            : 'border-line bg-surface text-ink hover:bg-surface-2 hover:border-muted/40'
        }`}
      >
        <div className="flex items-center justify-center w-5.5 h-5.5 rounded-lg bg-gold-soft text-gold shrink-0">
          <KhatamStar size={13} strokeWidth={2.4} />
        </div>

        <div className="flex items-center gap-1.5 text-caption font-semibold">
          <span>{currentModel.shortName}</span>
          {currentModel.parameters && (
            <span className="hidden sm:inline-block px-1.5 py-0.5 rounded text-[10px] font-mono font-medium bg-surface-2 text-muted border border-line">
              {currentModel.parameters.split(' ')[0]}
            </span>
          )}
        </div>

        <Icon
          name="chevron-down"
          size={14}
          className={`text-muted transition-transform duration-200 shrink-0 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Dropdown panel with FIXED HEIGHT & SEARCH BAR */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Select AI Model"
          className={`absolute ${
            align === 'right' ? 'right-0' : 'left-0'
          } mt-2 w-84 sm:w-102 h-[370px] rounded-2xl bg-surface border border-line shadow-2xl p-3 z-50 flex flex-col gap-2.5 animate-in fade-in zoom-in-95`}
        >
          {/* Header (fixed shrink-0) */}
          <div className="flex items-center justify-between px-1 pt-0.5 pb-2 border-b border-line shrink-0">
            <div className="flex flex-col">
              <span className="text-caption font-semibold text-ink">IFM AI Models</span>
              <span className="text-micro text-muted">MBZUAI Foundation LLMs</span>
            </div>
            <span className="text-[10px] uppercase font-mono font-bold tracking-wider px-2 py-0.5 rounded-full bg-accent-soft text-accent-text border border-accent/20 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
              Live API
            </span>
          </div>

          {/* Search Bar (fixed shrink-0) */}
          <div className="relative flex items-center shrink-0">
            <Icon
              name="search"
              size={14}
              className="absolute left-3 text-muted pointer-events-none"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search models (e.g. 375B, reasoning, MoVA)..."
              className="w-full h-9 pl-9 pr-8 rounded-xl bg-surface-2 border border-line text-caption text-ink placeholder:text-muted/70 focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30 transition-all font-ui"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search query"
                className="absolute right-2.5 w-5 h-5 rounded-md flex items-center justify-center text-muted hover:text-ink hover:bg-surface transition-colors cursor-pointer"
              >
                <Icon name="x" size={12} />
              </button>
            )}
          </div>

          {/* Model List (fills remaining height, fixed layout) */}
          <div className="flex-1 min-h-0 overflow-y-auto pr-1 flex flex-col gap-2">
            {filteredModels.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 gap-2 text-muted">
                <Icon name="search" size={22} className="text-muted/60" />
                <p className="m-0 text-caption font-medium text-ink">
                  No models found
                </p>
                <span className="text-micro text-muted max-w-xs">
                  No active models match &ldquo;{searchQuery}&rdquo;.
                </span>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="mt-1 px-3 py-1 rounded-lg bg-surface-2 hover:bg-surface border border-line text-caption text-ink font-medium transition-colors cursor-pointer"
                >
                  Clear search
                </button>
              </div>
            ) : (
              filteredModels.map((model) => {
                const isSelected = model.id === currentModel.id;
                return (
                  <button
                    key={model.id}
                    role="option"
                    aria-selected={isSelected}
                    type="button"
                    onClick={() => handleSelect(model)}
                    className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer flex flex-col gap-1.5 shrink-0 ${
                      isSelected
                        ? 'border-accent bg-accent-soft/30 text-ink shadow-xs'
                        : 'border-line/70 bg-surface hover:bg-surface-2 text-ink'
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
                        <span className="text-caption font-semibold text-ink">
                          {model.name}
                        </span>
                      </div>

                      <span
                        className={`text-[10px] font-medium px-2 py-0.5 rounded-md ${
                          model.badgeColor || 'bg-surface-2 text-muted'
                        }`}
                      >
                        {model.tag}
                      </span>
                    </div>

                    <p className="m-0 text-micro text-muted pl-6 leading-relaxed">
                      {model.description}
                    </p>

                    <div className="pl-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted font-mono">
                      <span>{model.architecture}</span>
                      <span>·</span>
                      <span>{model.parameters}</span>
                      <span>·</span>
                      <span className="text-accent-text font-medium">
                        {model.contextWindow} context
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Footer Status Bar (fixed shrink-0) */}
          <div className="pt-2 border-t border-line text-[11px] text-muted flex items-center justify-between shrink-0 px-1 font-mono">
            <div className="flex items-center gap-1.5">
              <span className="text-muted/60">Active:</span>
              <span className="font-semibold text-ink font-ui">{currentModel.shortName}</span>
            </div>
            <span className="text-accent-text">{currentModel.contextWindow} context</span>
          </div>
        </div>
      )}
    </div>
  );
}
