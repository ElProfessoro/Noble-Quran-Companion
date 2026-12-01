import { juzStarters, hizbStarters } from '../data/quranStructure';

/**
 * Get current Juz number based on Surah and Verse
 */
export function getJuz(surahId: number, verseNumber: number): number {
    // Find the last juz starter that is <= current position
    // Iterate in reverse to find the "latest" starter that matches
    for (let i = juzStarters.length - 1; i >= 0; i--) {
        const starter = juzStarters[i];
        if (surahId > starter.surah || (surahId === starter.surah && verseNumber >= starter.verse)) {
            return starter.id;
        }
    }
    return 1; // Default
}

/**
 * Get current Hizb number based on Surah and Verse
 */
export function getHizb(surahId: number, verseNumber: number): number {
    // Find the last hizb starter that is <= current position
    for (let i = hizbStarters.length - 1; i >= 0; i--) {
        const starter = hizbStarters[i];
        if (surahId > starter.surah || (surahId === starter.surah && verseNumber >= starter.verse)) {
            return starter.id;
        }
    }
    return 1; // Default
}

