export type TabType = 'Timed segments' | 'Edited text' | 'Original';

export interface TranscriptSegment {
  time: string;
  lang: 'ar' | 'en';
  text: string;
  active?: boolean;
  startSeconds?: number;
}

export interface WaveformBar {
  h: string;
  c?: string;
  anim?: string;
  delay?: string;
}
