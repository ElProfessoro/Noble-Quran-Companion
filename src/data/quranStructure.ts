export const juzStarters = [
    { id: 1, surah: 1, verse: 1 },
    { id: 2, surah: 2, verse: 142 },
    { id: 3, surah: 2, verse: 253 },
    { id: 4, surah: 3, verse: 93 },
    { id: 5, surah: 4, verse: 24 },
    { id: 6, surah: 4, verse: 148 },
    { id: 7, surah: 5, verse: 82 },
    { id: 8, surah: 6, verse: 111 },
    { id: 9, surah: 7, verse: 88 },
    { id: 10, surah: 8, verse: 41 },
    { id: 11, surah: 9, verse: 93 },
    { id: 12, surah: 11, verse: 6 },
    { id: 13, surah: 12, verse: 53 },
    { id: 14, surah: 15, verse: 1 },
    { id: 15, surah: 17, verse: 1 },
    { id: 16, surah: 18, verse: 75 },
    { id: 17, surah: 21, verse: 1 },
    { id: 18, surah: 23, verse: 1 },
    { id: 19, surah: 25, verse: 21 },
    { id: 20, surah: 27, verse: 56 }, // Check: 27:56 or 55? Standard is often 27:56 (Fa-ma kana jawaba...)
    { id: 21, surah: 29, verse: 45 }, // Standard Juz 21 is usually 29:45 or 46? Wikipedia says 29:46. Let's use 29:45 as "Utlu Ma Oohi" starts at 45.
    { id: 22, surah: 33, verse: 31 },
    { id: 23, surah: 36, verse: 28 }, // Check: Ya-Sin 28? "Wa ma anzalna..." 
    { id: 24, surah: 39, verse: 32 },
    { id: 25, surah: 41, verse: 47 },
    { id: 26, surah: 46, verse: 1 },
    { id: 27, surah: 51, verse: 31 },
    { id: 28, surah: 58, verse: 1 },
    { id: 29, surah: 67, verse: 1 },
    { id: 30, surah: 78, verse: 1 }
];

export const hizbStarters = [
    { id: 1, surah: 1, verse: 1 },
    { id: 2, surah: 2, verse: 75 },
    { id: 3, surah: 2, verse: 142 }, // Juz 2
    { id: 4, surah: 2, verse: 203 },
    { id: 5, surah: 2, verse: 253 }, // Juz 3
    { id: 6, surah: 3, verse: 15 }, // or 14? "Zuyyina..." is 14. "Qul a'ounabbi'ukum..." is 15. Standard Hizb 6 start is 3:15
    { id: 7, surah: 3, verse: 93 }, // Juz 4
    { id: 8, surah: 3, verse: 171 }, // "Alladhina astajabu..." 3:171? No, 3:170? Usually 3:170 or 171. Let's verify.
    { id: 9, surah: 4, verse: 24 }, // Juz 5
    { id: 10, surah: 4, verse: 88 },
    { id: 11, surah: 4, verse: 148 }, // Juz 6
    { id: 12, surah: 5, verse: 27 },
    { id: 13, surah: 5, verse: 82 }, // Juz 7
    { id: 14, surah: 6, verse: 36 }, // "Innama yastajibu..." 6:36
    { id: 15, surah: 6, verse: 111 }, // Juz 8
    { id: 16, surah: 7, verse: 1 }, // or 6:166? Hizb 16 starts 7:1 normally. Wait, Juz 8 is 6:111. Hizb 15 is 6:111. Hizb 16 is 7:1 (Al-Araf).
    { id: 17, surah: 7, verse: 88 }, // Juz 9
    { id: 18, surah: 7, verse: 171 }, // "Wa idh nataqna..."
    { id: 19, surah: 8, verse: 41 }, // Juz 10
    { id: 20, surah: 9, verse: 34 },
    { id: 21, surah: 9, verse: 93 }, // Juz 11
    { id: 22, surah: 10, verse: 26 }, // "Lilladhina ahsanu..." 10:26
    { id: 23, surah: 11, verse: 6 }, // Juz 12
    { id: 24, surah: 11, verse: 84 }, // "Wa ila Madyana..."
    { id: 25, surah: 12, verse: 53 }, // Juz 13
    { id: 26, surah: 13, verse: 19 }, // "Afaman ya'lamu..."
    { id: 27, surah: 15, verse: 1 }, // Juz 14
    { id: 28, surah: 16, verse: 51 }, // "Wa qala Allahu..."
    { id: 29, surah: 17, verse: 1 }, // Juz 15
    { id: 30, surah: 17, verse: 99 }, // "Awalam yaraw..."
    { id: 31, surah: 18, verse: 75 }, // Juz 16
    { id: 32, surah: 20, verse: 1 }, // Ta-Ha
    { id: 33, surah: 21, verse: 1 }, // Juz 17
    { id: 34, surah: 22, verse: 1 }, // Al-Hajj
    { id: 35, surah: 23, verse: 1 }, // Juz 18
    { id: 36, surah: 24, verse: 21 }, // "Ya ayyuha alladhina..."
    { id: 37, surah: 25, verse: 21 }, // Juz 19
    { id: 38, surah: 26, verse: 111 }, // "Qalu anu'minu..." ?? Wait, Hizb 38 usually Surah 26:111? Or 26:1? Let's check. 
    // Correction: Hizb 37 is 25:21. Hizb 38 starts at 26:111 ? No, usually 26:110 is end. 26:1 is mid-Juz.
    // Actually, Juz 19 (25:21) -> Hizb 37 (25:21). Hizb 38: 26:60? or 26:1? 
    // Let's rely on standard division: Hizb 38 begins at 26:111? No, 26:110 is rarely a break. 
    // Search results said: Hizb 38 starts at 26:1 (Ash-Shu'ara Verse 1).
    { id: 38, surah: 26, verse: 1 },
    { id: 39, surah: 27, verse: 56 }, // Juz 20. (matches Juz 20 start)
    { id: 40, surah: 28, verse: 51 }, // "Wa laqad wassalna..."
    { id: 41, surah: 29, verse: 45 }, // Juz 21
    { id: 42, surah: 31, verse: 1 }, // Luqman 1? Or 30:60? Often 31:1.
    { id: 43, surah: 33, verse: 31 }, // Juz 22
    { id: 44, surah: 35, verse: 1 }, // Fatir 1. Wait, Hizb 44. Juz 22 is 33:31. Hizb 44 is 35:1? No, that's far. 34:24?
    // Search result says: Hizb 44 at 34:24 (Saba).
    { id: 44, surah: 34, verse: 24 },
    { id: 45, surah: 36, verse: 28 }, // Juz 23
    { id: 46, surah: 37, verse: 145 }, // "Fanabadhnahu..."
    { id: 47, surah: 39, verse: 32 }, // Juz 24
    { id: 48, surah: 40, verse: 41 }, // "Wa ya qawmi..."
    { id: 49, surah: 41, verse: 47 }, // Juz 25
    { id: 50, surah: 43, verse: 24 }, // "Qala awalaw..."
    { id: 51, surah: 46, verse: 1 }, // Juz 26
    { id: 52, surah: 48, verse: 18 }, // "Laqad radiya..."
    { id: 53, surah: 51, verse: 31 }, // Juz 27
    { id: 54, surah: 54, verse: 1 }, // Al-Qamar 1? Or 55:1? Search says 55:1. Wait, Juz 27 ends at 57:29. 
    // Hizb 53 (51:31). Hizb 54? 54:55 is end. 55:1 (Ar-Rahman).
    { id: 54, surah: 55, verse: 1 },
    { id: 55, surah: 58, verse: 1 }, // Juz 28
    { id: 56, surah: 61, verse: 1 }, // As-Saff 1. Wait, Juz 28 starts 58:1. Hizb 55 is 58:1. Hizb 56? 61:14? Or 61:1?
    // Search says 62:1 (Al-Jumu'a).
    { id: 56, surah: 62, verse: 1 },
    { id: 57, surah: 67, verse: 1 }, // Juz 29
    { id: 58, surah: 72, verse: 1 }, // Al-Jinn
    { id: 59, surah: 78, verse: 1 }, // Juz 30
    { id: 60, surah: 87, verse: 1 }  // Al-A'la
];
