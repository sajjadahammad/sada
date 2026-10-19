import React, { useMemo } from 'react';
import Link from 'next/link';
import { NoteItem } from '@/types/note';
import { WaitingTask } from '@/types/task';
import { Icon } from '@/components/icons/Icon';

export interface AskSuggestionsCardProps {
  className?: string;
  notes?: NoteItem[];
  tasks?: WaitingTask[];
  recentTitle?: string;
  isLoading?: boolean;
}

export function AskSuggestionsCard({
  className = '',
  notes = [],
  tasks = [],
  recentTitle,
  isLoading = false,
}: AskSuggestionsCardProps) {
  const suggestions = useMemo(() => {
    // If no notes are provided, check fallback recentTitle
    if (notes.length === 0) {
      if (!recentTitle) return [];
      return [
        {
          text: `What are the key takeaways from "${recentTitle}"?`,
          dir: 'ltr' as const,
          lang: 'en' as const,
        },
      ];
    }

    const items: Array<{ text: string; dir: 'ltr' | 'rtl'; lang: 'en' | 'ar' }> = [];
    const note0 = notes[0];
    const isNote0Ar =
      note0.lang?.toLowerCase().includes('arabic') ||
      /[\u0600-\u06FF]/.test(note0.title + ' ' + (note0.text || ''));

    // 1. Primary suggestion focused on most recent note
    if (isNote0Ar) {
      items.push({
        text: `ما هي أهم النقاط والقرارات في "${note0.title}"؟`,
        dir: 'rtl',
        lang: 'ar',
      });
    } else {
      items.push({
        text: `What are the key takeaways from "${note0.title}"?`,
        dir: 'ltr',
        lang: 'en',
      });
    }

    // 2. Suggestion based on pending tasks or cross-note comparison
    if (tasks.length > 0) {
      const task0 = tasks[0];
      const isTask0Ar = /[\u0600-\u06FF]/.test(task0.title);
      if (tasks.length === 1) {
        items.push({
          text: isTask0Ar
            ? `ما هي الخطوات التالية لتنفيذ مهمة "${task0.title}"؟`
            : `What are the next steps for task "${task0.title}"?`,
          dir: isTask0Ar ? 'rtl' : 'ltr',
          lang: isTask0Ar ? 'ar' : 'en',
        });
      } else {
        items.push({
          text: `Summarize my ${tasks.length} pending tasks waiting on me`,
          dir: 'ltr',
          lang: 'en',
        });
      }
    } else if (notes.length > 1) {
      const note1 = notes[1];
      const hasArabic =
        isNote0Ar ||
        note1.lang?.toLowerCase().includes('arabic') ||
        /[\u0600-\u06FF]/.test(note1.title);

      if (hasArabic) {
        items.push({
          text: `قارن بين ما تمت مناقشته في "${note0.title}" و "${note1.title}"`,
          dir: 'rtl',
          lang: 'ar',
        });
      } else {
        items.push({
          text: `Compare what was discussed in "${note0.title}" and "${note1.title}"`,
          dir: 'ltr',
          lang: 'en',
        });
      }
    } else {
      // Single note, no tasks: extract action items
      if (isNote0Ar) {
        items.push({
          text: `استخرج المهام والطلبات المطلوبة من "${note0.title}"`,
          dir: 'rtl',
          lang: 'ar',
        });
      } else {
        items.push({
          text: `Extract action items and commitments from "${note0.title}"`,
          dir: 'ltr',
          lang: 'en',
        });
      }
    }

    // 3. Broader multi-note synthesis or query discovery
    if (notes.length >= 3) {
      const arCount = notes.filter(
        (n) => n.lang?.toLowerCase().includes('arabic') || /[\u0600-\u06FF]/.test(n.title)
      ).length;
      const enCount = notes.length - arCount;

      if (arCount > 0 && enCount > 0) {
        items.push({
          text: `ما هي المواضيع المشتركة بين تسجيلاتي بالعربية والإنجليزية؟`,
          dir: 'rtl',
          lang: 'ar',
        });
      } else if (arCount > 0) {
        items.push({
          text: `هل توجد أي مواعيد أو طلبات معلقة في تسجيلاتي؟`,
          dir: 'rtl',
          lang: 'ar',
        });
      } else {
        items.push({
          text: `What common themes appear across my ${notes.length} voice notes?`,
          dir: 'ltr',
          lang: 'en',
        });
      }
    } else if (notes.length === 2) {
      const note1 = notes[1];
      const isNote1Ar =
        note1.lang?.toLowerCase().includes('arabic') ||
        /[\u0600-\u06FF]/.test(note1.title);
      items.push({
        text: isNote1Ar
          ? `لخص النقاط المشتركة بين التسجيلين الأخيرين`
          : `Summarize the common points between my two recent notes`,
        dir: isNote1Ar ? 'rtl' : 'ltr',
        lang: isNote1Ar ? 'ar' : 'en',
      });
    } else {
      // Single note
      if (isNote0Ar) {
        items.push({
          text: `لخص ما ورد في "${note0.title}" في 3 نقاط محددة`,
          dir: 'rtl',
          lang: 'ar',
        });
      } else {
        items.push({
          text: `Summarize "${note0.title}" in 3 concise bullet points`,
          dir: 'ltr',
          lang: 'en',
        });
      }
    }

    return items;
  }, [notes, tasks, recentTitle]);

  return (
    <section
      className={`relative overflow-hidden p-5.5 rounded-2xl bg-surface-2 flex flex-col gap-3.5 ${className}`}
    >
      <div className="flex items-center justify-between">
        <h2 className="m-0 font-display font-semibold text-headline">
          Ask across your notes
        </h2>
        {notes.length > 0 && (
          <span className="text-micro px-2 py-0.5 rounded-full bg-surface text-muted border border-line font-medium">
            {notes.length} {notes.length === 1 ? 'note' : 'notes'}
          </span>
        )}
      </div>

      {isLoading && suggestions.length === 0 ? (
        <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading suggestions">
          {[0, 1].map((i) => (
            <div key={i} className="h-11 rounded-xl bg-surface/60 animate-pulse" />
          ))}
        </div>
      ) : suggestions.length === 0 ? (
        <div className="py-5 px-3 rounded-xl bg-surface/60 border border-line/60 flex flex-col items-center justify-center text-center gap-2">
          <Icon name="chat" size={20} className="text-accent" />
          <div className="flex flex-col gap-0.5">
            <p className="m-0 text-caption font-semibold text-ink">No voice notes to query yet</p>
            <p className="m-0 text-micro text-muted max-w-xs leading-relaxed">
              Record a voice note or upload audio above to unlock dynamic AI suggestions across your transcripts.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {suggestions.map((item, i) => (
            <Link
              key={i}
              href={`/chat?q=${encodeURIComponent(item.text)}`}
              lang={item.lang}
              dir={item.dir}
              className="p-3 px-3.5 rounded-xl bg-surface text-ink no-underline text-caption leading-relaxed hover:border-line border border-transparent transition-all hover:translate-x-0.5 flex items-start gap-2.5 group"
            >
              <span className="text-accent text-micro shrink-0 mt-0.5 opacity-70 group-hover:opacity-100 transition-opacity">
                ✦
              </span>
              <span className="flex-1 leading-snug">{item.text}</span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
