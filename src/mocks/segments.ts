import { TranscriptSegment } from '@/types/transcript';

export const mockSegments: TranscriptSegment[] = [
  {
    time: '0:00',
    lang: 'ar',
    text: 'السلام عليكم، بخصوص الـ landing page اللي سويتها الأسبوع الماضي، عندي كم ملاحظة.',
    startSeconds: 0,
  },
  {
    time: '0:41',
    lang: 'ar',
    text: 'نبي نغيّر الـ hero section، وإذا تقدر ترسل لنا النسخة الجديدة قبل يوم الخميس يكون ممتاز.',
    startSeconds: 41,
  },
  {
    time: '1:12',
    lang: 'ar',
    text: 'والـ logo يكون أوضح شوي على الخلفية الداكنة، حالياً ما يبين.',
    active: true,
    startSeconds: 72,
  },
  {
    time: '1:48',
    lang: 'en',
    text: 'Also the pricing section needs three tiers, not two. Basic, Studio and Agency.',
    startSeconds: 108,
  },
  {
    time: '2:30',
    lang: 'ar',
    text: 'وبعد ما تخلص الـ homepage أرسل لي الـ invoice على الإيميل.',
    startSeconds: 150,
  },
  {
    time: '3:05',
    lang: 'en',
    text: 'That’s everything for now. Thanks, talk soon!',
    startSeconds: 185,
  },
];

// 72 waveform bar heights computed from sada.html formula
export function getWaveformBarHeights(): number[] {
  const bars: number[] = [];
  for (let i = 0; i < 72; i++) {
    const h = 8 + Math.round(Math.abs(Math.sin(i * 0.61) * Math.cos(i * 0.17) + 0.35 * Math.sin(i * 1.9)) * 36);
    bars.push(Math.min(h, 46));
  }
  return bars;
}

export function getHeroBarHeights(): number[] {
  return [10, 18, 28, 16, 34, 22, 40, 26, 14, 30, 20, 36, 18, 10];
}

export function getRecorderBarHeights(): number[] {
  const bars: number[] = [];
  for (let i = 0; i < 28; i++) {
    const h = 6 + Math.round(Math.abs(Math.sin(i * 0.83) + 0.5 * Math.cos(i * 0.37)) * 24);
    bars.push(Math.min(h, 42));
  }
  return bars;
}

export function getAuthBarHeights(): number[] {
  return [8, 14, 22, 12, 26, 18, 30, 20, 10, 24, 16, 28, 12, 20, 26, 14, 8, 18, 24, 12, 16, 10];
}
