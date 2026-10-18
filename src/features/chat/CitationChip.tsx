import React from 'react';
import Link from 'next/link';

export interface CitationChipProps {
  label: string;
  href?: string;
  className?: string;
}

export function CitationChip({
  label,
  href = '/notes/note-landing-page',
  className = '',
}: CitationChipProps) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center text-micro py-0.5 px-2 rounded-md bg-gold-soft text-gold font-medium no-underline whitespace-nowrap hover:opacity-85 transition-opacity ms-1 ${className}`}
    >
      {label}
    </Link>
  );
}
