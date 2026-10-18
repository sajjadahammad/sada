import React from 'react';
import Link from 'next/link';

export interface AskSuggestionsCardProps {
  className?: string;
  recentTitle?: string;
}

export function AskSuggestionsCard({ className = '', recentTitle }: AskSuggestionsCardProps) {
  const suggestions = [
    {
      text: recentTitle
        ? `What are the key points in "${recentTitle}"?`
        : 'Summarize my recent voice notes',
      dir: 'ltr',
      lang: 'en',
    },
    {
      text: 'ما هي المهام والطلبات العاجلة في ملاحظاتي؟',
      dir: 'rtl',
      lang: 'ar',
    },
    {
      text: 'Find pending requests without a task yet',
      dir: 'ltr',
      lang: 'en',
    },
  ];

  return (
    <section
      className={`relative overflow-hidden p-5.5 rounded-2xl bg-surface-2 flex flex-col gap-3 ${className}`}
    >
      <h2 className="m-0 font-display font-semibold text-headline">
        Ask across your notes
      </h2>
      <div className="flex flex-col gap-2">
        {suggestions.map((item, i) => (
          <Link
            key={i}
            href={`/chat?q=${encodeURIComponent(item.text)}`}
            lang={item.lang}
            dir={item.dir}
            className="p-3 px-3.5 rounded-xl bg-surface text-ink no-underline text-caption leading-relaxed hover:border-line border border-transparent transition-all hover:translate-x-0.5"
          >
            {item.text}
          </Link>
        ))}
      </div>
    </section>
  );
}
