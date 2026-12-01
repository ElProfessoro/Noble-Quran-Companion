import { create } from 'zustand';

interface AudioState {
    isPlaying: boolean;
    currentSurahId: number | null;
    currentVerseId: number | null; // Corresponds to verse_number

    setIsPlaying: (isPlaying: boolean) => void;
    setPlayback: (surahId: number, verseId: number) => void;
    playSurah: (surahId: number, verseId?: number) => Promise<void>;
    pauseAudio: () => Promise<void>;
    resumeAudio: () => Promise<void>;
    seekToVerse: (verseId: number) => Promise<void>;
}

export const useAudioStore = create<AudioState>((set) => ({
    isPlaying: false,
    currentSurahId: null,
    currentVerseId: null,

    setIsPlaying: (isPlaying) => set({ isPlaying }),
    setPlayback: (surahId, verseId) => set({ currentSurahId: surahId, currentVerseId: verseId }),

    // Actions that delegate to AudioService or internal logic
    playSurah: async (surahId, verseId = 1) => {
        // Implementation note: Ideally this calls AudioService.playSurah
        // But store shouldn't import service if service imports store (cycle).
        // However, AudioService imports store to set state.
        // So components should call AudioService directly?
        // ReaderScreen was calling store.playSurah.
        // Let's stub it or move logic here if simple.
        // Actually, AudioService.playSurah is what we want.
        // If we can't import AudioService here due to cycle, we should use a separate controller or let component call Service.
        // For now, let's add the signature to interface and implement as a pass-through if possible,
        // or cleaner: Component should call AudioService.playSurah(surahId).
        // BUT ReaderScreen uses `const { playSurah } = useAudioStore()`.
        // So we must provide it here.
        const { playSurah } = require('../services/AudioService'); // Lazy import to avoid cycle?
        await playSurah(surahId, 7, verseId); // Default count?
    },
    pauseAudio: async () => {
        const { pausePlayback } = require('../services/AudioService');
        await pausePlayback();
    },
    resumeAudio: async () => {
        const { resumePlayback } = require('../services/AudioService');
        await resumePlayback();
    },
    seekToVerse: async (verseId) => {
        // AudioService doesn't have explicit seekToVerse, but playVerse does specific.
        // Or TrackPlayer.skip to index.
        const { playVerse } = require('../services/AudioService');
        const state = useAudioStore.getState();
        if (state.currentSurahId) {
            await playVerse(state.currentSurahId, verseId);
        }
    }
}));
