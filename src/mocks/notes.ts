import { NoteItem, FolderItem } from '@/types/note';

export const mockNotes: NoteItem[] = [
  {
    id: 'note-landing-page',
    glyph: 'ع+',
    title: 'Landing page redesign, Al Noor Studio',
    folder: 'Clients · Al Noor',
    lang: 'Arabic + English',
    duration: '4:32',
    durationSeconds: 272,
    when: 'Today, 11:20',
    status: 'Transcribed',
    s: 'done',
    text: 'السلام عليكم، بخصوص الـ landing page اللي سويتها الأسبوع الماضي، عندي كم ملاحظة. نبي نغيّر الـ hero section، وإذا تقدر ترسل لنا النسخة الجديدة قبل يوم الخميس يكون ممتاز. والـ logo يكون أوضح شوي على الخلفية الداكنة، حالياً ما يبين. Also the pricing section needs three tiers, not two. Basic, Studio and Agency. وبعد ما تخلص الـ homepage أرسل لي الـ invoice على الإيميل. That’s everything for now. Thanks, talk soon!'
  },
  {
    id: 'note-bait-al-qahwa',
    glyph: 'ع',
    title: 'مراجعة الهوية البصرية للمطعم',
    folder: 'Clients · Bait Al Qahwa',
    lang: 'Arabic · Gulf',
    duration: '7:15',
    durationSeconds: 435,
    when: 'Today, 09:05',
    status: 'Transcribed',
    s: 'done',
    text: 'مرحباً، راجعنا خيارات الهوية البصرية وشعار بيت القهوة. نحتاج نعدل درجات اللون البني والذهبي ونتأكد من وضوح الخط في اللوحات الخارجية.'
  },
  {
    id: 'note-podcast-intro',
    glyph: 'EN',
    title: 'Podcast intro brief',
    folder: 'Podcast',
    lang: 'English',
    duration: '2:08',
    durationSeconds: 128,
    when: 'Today, 08:40',
    status: 'Transcribing…',
    s: 'proc',
    text: 'Recording audio brief for season two podcast intro music and host voiceover pacing.'
  },
  {
    id: 'note-invoice-reminder',
    glyph: 'ع',
    title: 'تذكير بالفاتورة من حمد',
    folder: 'Clients · Al Noor',
    lang: 'Arabic',
    duration: '0:41',
    durationSeconds: 41,
    when: 'Yesterday',
    status: 'Transcribed',
    s: 'done',
    text: 'تذكير بإرسال مسودة الفاتورة النهائية للمشروع وتفاصيل الحساب البنكي لتحويل المستحقات.'
  },
  {
    id: 'note-menu-shoot',
    glyph: 'EN',
    title: 'Menu photography shoot',
    folder: 'Clients · Bait Al Qahwa',
    lang: 'English',
    duration: '11:50',
    durationSeconds: 710,
    when: 'Yesterday',
    status: 'Failed · Retry',
    s: 'fail',
    text: 'Audio recording quality degraded due to background kitchen noise.'
  },
  {
    id: 'note-voice-memo',
    glyph: '—',
    title: 'Voice memo, 9:14 AM',
    folder: 'Personal ideas',
    lang: 'Auto-detect',
    duration: '0:12',
    durationSeconds: 12,
    when: '16 Oct',
    status: 'No speech detected',
    s: 'none',
    text: ''
  }
];

export const mockFolders: FolderItem[] = [
  { name: 'Clients · Al Noor', count: 8 },
  { name: 'Clients · Bait Al Qahwa', count: 5 },
  { name: 'Podcast', count: 3 },
  { name: 'Personal ideas', count: 6 },
];

export function getRecentNotes(): NoteItem[] {
  return mockNotes;
}

export function getNoteById(id: string): NoteItem | undefined {
  return mockNotes.find(n => n.id === id) || mockNotes[0];
}
