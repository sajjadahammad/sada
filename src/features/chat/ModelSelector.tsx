'use client';

import React, { useState, useRef, useEffect } from 'react';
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
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedModelId = useWorkspaceUIStore((s) => s.selectedModel);
  const setSelectedModel = useWorkspaceUIStore((s) => s.setSelectedModel);

  const currentModel =
    IFM_MODELS.find((m) => m.id === selectedModelId) || IFM_MODELS[0];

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

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      {/* Model trigger button */}
      <button
        type="button"
        id="model-selector-button"
        aria-haspopup="listbox"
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

      {/* Dropdown panel */}
      {isOpen && (
        <div
          role="listbox"
          aria-label="Select AI Model"
          className={`absolute ${
            align === 'right' ? 'right-0' : 'left-0'
          } mt-2 w-80 sm:w-96 rounded-2xl bg-surface border border-line shadow-lg p-2.5 z-50 flex flex-col gap-1.5 animate-in fade-in zoom-in-95`}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-2.5 py-2 border-b border-line mb-1">
            <div className="flex flex-col">
              <span className="text-caption font-semibold text-ink">IFM AI Models</span>
              <span className="text-micro text-muted">MBZUAI Foundation LLMs</span>
            </div>
            <span className="text-[10px] uppercase font-mono font-bold tracking-wider px-2 py-0.5 rounded-full bg-accent-soft text-accent-text border border-accent/20">
              Live API
            </span>
          </div>

          {/* Model options */}
          {IFM_MODELS.map((model) => {
            const isSelected = model.id === currentModel.id;
            return (
              <button
                key={model.id}
                role="option"
                aria-selected={isSelected}
                type="button"
                onClick={() => handleSelect(model)}
                className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer flex flex-col gap-1.5 ${
                  isSelected
                    ? 'border-accent bg-accent-soft/30 text-ink shadow-xs'
                    : 'border-transparent bg-transparent hover:bg-surface-2 text-ink'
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
                  <span className="text-accent-text font-medium">{model.contextWindow} context</span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
