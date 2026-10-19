export type NoteStatus = 'done' | 'proc' | 'fail' | 'none';

export interface NoteItem {
  id: string;
  glyph: string;
  title: string;
  folder: string;
  lang: string;
  duration: string;
  durationSeconds?: number;
  when: string;
  status: string;
  s: NoteStatus;
  delay?: string;
  text?: string;
  tags?: string[];
}

export interface FolderItem {
  name: string;
  count: number;
}
