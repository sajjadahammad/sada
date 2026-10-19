import { create } from 'zustand';

// ---------------------------------------------------------------------------
// 1. Audio Player Store: Persistent playback state across notes and views
// ---------------------------------------------------------------------------
export interface AudioPlayerState {
  currentNoteId: string | null;
  currentTitle: string;
  audioUrl: string | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  speed: '1×' | '1.25×' | '1.5×' | '2×';
  seekTarget: number | null;

  setTrack: (noteId: string, title: string, audioUrl: string, duration?: number) => void;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  setCurrentTime: (time: number) => void;
  setDuration: (duration: number) => void;
  setSpeed: (speed: '1×' | '1.25×' | '1.5×' | '2×') => void;
  seekTo: (time: number) => void;
  resetSeekTarget: () => void;
  stop: () => void;
}

export const useAudioPlayerStore = create<AudioPlayerState>((set) => ({
  currentNoteId: null,
  currentTitle: '',
  audioUrl: null,
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  speed: '1×',
  seekTarget: null,

  setTrack: (noteId, title, audioUrl, duration = 0) =>
    set({
      currentNoteId: noteId,
      currentTitle: title,
      audioUrl,
      duration,
      currentTime: 0,
      isPlaying: true,
      seekTarget: 0,
    }),

  play: () => set({ isPlaying: true }),
  pause: () => set({ isPlaying: false }),
  togglePlay: () => set((state) => ({ isPlaying: !state.isPlaying })),
  setCurrentTime: (currentTime) => set({ currentTime }),
  setDuration: (duration) => set({ duration }),
  setSpeed: (speed) => set({ speed }),
  seekTo: (seekTarget) => set({ seekTarget, currentTime: seekTarget }),
  resetSeekTarget: () => set({ seekTarget: null }),
  stop: () =>
    set({
      isPlaying: false,
      currentTime: 0,
      currentNoteId: null,
      audioUrl: null,
      seekTarget: null,
    }),
}));

// ---------------------------------------------------------------------------
// 2. Workspace UI Store: Global filters, search, and navigation state
// ---------------------------------------------------------------------------
import { DEFAULT_IFM_MODEL } from './models';

export interface WorkspaceUIState {
  searchQuery: string;
  selectedFolder: string | null;
  selectedTag: string | null;
  selectedModel: string;

  setSearchQuery: (query: string) => void;
  setSelectedFolder: (folder: string | null) => void;
  setSelectedTag: (tag: string | null) => void;
  setSelectedModel: (model: string) => void;
  /** Apply the saved model choice. Runs after mount so server and client render the same first paint. */
  hydrateSelectedModel: () => void;
  clearFilters: () => void;
}

export const useWorkspaceUIStore = create<WorkspaceUIState>((set) => ({
  searchQuery: '',
  selectedFolder: null,
  selectedTag: null,
  selectedModel: DEFAULT_IFM_MODEL,

  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSelectedFolder: (selectedFolder) =>
    set((state) => ({
      selectedFolder: state.selectedFolder === selectedFolder ? null : selectedFolder,
    })),
  setSelectedTag: (selectedTag) =>
    set((state) => ({
      selectedTag: state.selectedTag === selectedTag ? null : selectedTag,
    })),
  setSelectedModel: (selectedModel) => {
    try {
      localStorage.setItem('sada_selected_model', selectedModel);
    } catch {}
    set({ selectedModel });
  },
  hydrateSelectedModel: () => {
    try {
      const saved = localStorage.getItem('sada_selected_model');
      if (saved) set({ selectedModel: saved });
    } catch {}
  },
  clearFilters: () => set({ searchQuery: '', selectedFolder: null, selectedTag: null }),
}));
