import React from 'react';

export type NoteFilterOption = 'All' | 'Arabic' | 'English' | 'Mixed' | 'Needs attention';

export interface NoteFiltersProps {
  selected: NoteFilterOption;
  onChange: (filter: NoteFilterOption) => void;
  className?: string;
}

export function NoteFilters({ selected, onChange, className = '' }: NoteFiltersProps) {
  const filterOptions: NoteFilterOption[] = [
    'All',
    'Arabic',
    'English',
    'Mixed',
    'Needs attention',
  ];

  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`}>
      {filterOptions.map((filter) => {
        const isSelected = selected === filter;
        return (
          <button
            key={filter}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onChange(filter)}
            className={`h-8.5 px-3.5 rounded-full text-caption transition-colors cursor-pointer border ${
              isSelected
                ? 'bg-ink text-bg border-ink font-medium'
                : 'bg-transparent text-ink border-line hover:border-muted'
            }`}
          >
            {filter}
          </button>
        );
      })}
    </div>
  );
}
