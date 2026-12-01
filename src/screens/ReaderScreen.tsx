import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Modal, TouchableOpacity, ScrollView, Platform, Pressable, Animated, FlatList, ViewToken } from 'react-native';
import { Verse } from '../types';
import { initDatabase, getDB, recordVersesRead, getVersesBySurah, getMarkersForSurah } from '../db/database';
import { VerseMarker } from '../components/VerseMarker';
import { useAudioStore } from '../store/audioStore';
import VerseItem from '../components/VerseItem';
import ReadingProgress from '../components/ReadingProgress';
import { useSettingsStore } from '../store/settingsStore';
import { themes } from '../constants/theme';

import { RouteProp, useRoute, useNavigation } from '@react-navigation/native';
import { RootStackParamList } from '../types/navigation';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type ReaderScreenRouteProp = RouteProp<RootStackParamList, 'Reader'>;

// On resume, verses rendered below the saved verse so the screen is filled once we jump to it
const RESUME_EXTRA_VERSES = 5;

const ReaderScreen = () => {
    const route = useRoute<ReaderScreenRouteProp>();
    const { surahId, initialVerse } = route.params;
    const insets = useSafeAreaInsets();

    const listRef = useRef<FlatList>(null);
    const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

    const [verses, setVerses] = useState<Verse[]>([]);
    const [markers, setMarkers] = useState<Record<number, { type: 'juz' | 'hizb'; value: number }>>({});
    const [loading, setLoading] = useState(true);
    const [selectedTafsirVerse, setSelectedTafsirVerse] = useState<Verse | null>(null);
    const [surahName, setSurahName] = useState("");
    // Index of the verse to resume at (0 = top of the surah, no jump needed)
    const [resumeIndex, setResumeIndex] = useState(0);
    // While resuming, the list stays hidden until it has jumped to the saved verse
    const [isPositioned, setIsPositioned] = useState(!initialVerse || initialVerse <= 1);
    const positionedRef = useRef(isPositioned);
    const [currentVerse, setCurrentVerse] = useState(initialVerse ?? 1);
    const [lastVisibleVerse, setLastVisibleVerse] = useState(initialVerse ?? 1);
    const [showControls, setShowControls] = useState(false);
    const isScrolling = useRef(false);

    const { theme: themeMode, toggleArabic, togglePhonetic, toggleTranslation, setTheme, setLastRead } = useSettingsStore();
    const theme = themes[themeMode];

    const audioStore = useAudioStore();
    const {
        isPlaying,
        currentVerseId: audioVerseId,
        currentSurahId: audioSurahId,
        playSurah,
        pauseAudio,
        resumeAudio,
        seekToVerse
    } = audioStore;

    useEffect(() => {
        let isMounted = true;
        const loadData = async () => {
            try {
                await initDatabase();
                const db = await getDB();

                // Get Surah Info - use phonetic name with French in parentheses
                const surahInfo = await db.getFirstAsync<{ name_phonetic: string; name_fr: string }>(
                    'SELECT name_phonetic, name_fr FROM surahs WHERE id = ?',
                    [surahId]
                );
                if (surahInfo) setSurahName(`${surahInfo.name_phonetic} (${surahInfo.name_fr})`);

                // Fetch Verses
                const result = await db.getAllAsync<Verse>(
                    'SELECT * FROM verses WHERE surah_id = ? ORDER BY verse_number ASC',
                    [surahId]
                );
                const target = initialVerse
                    ? Math.min(Math.max(initialVerse - 1, 0), Math.max(result.length - 1, 0))
                    : 0;
                setResumeIndex(target);
                if (target === 0) {
                    positionedRef.current = true;
                    setIsPositioned(true);
                }
                setVerses(result);
            } catch (e) {
                console.error("Failed to load verses", e);
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, [surahId]);

    const handlePressTafsir = useCallback((verse: Verse) => {
        setSelectedTafsirVerse(verse);
    }, []);

    // === Resume Reading Logic ===
    // Every verse up to the saved one is rendered in the first pass (initialNumToRender) while the
    // list is hidden. Once the saved verse is laid out, all heights above it are known, so
    // scrollToIndex lands exactly on it; only then is the list shown. Nothing scrolls on screen,
    // and scrolling back up never jumps because the verses above are already measured.
    const jumpToResumeVerse = useCallback(() => {
        if (positionedRef.current) return;
        // Wait one frame so the list has registered the layout of every verse above the target
        requestAnimationFrame(() => {
            if (positionedRef.current) return;
            positionedRef.current = true;
            listRef.current?.scrollToIndex({ index: resumeIndex, animated: false });
            requestAnimationFrame(() => setIsPositioned(true));
        });
    }, [resumeIndex]);

    // Safety net: never leave the list hidden if the saved verse's layout event never arrives
    useEffect(() => {
        if (loading || isPositioned) return;
        const timer = setTimeout(jumpToResumeVerse, 1500);
        return () => clearTimeout(timer);
    }, [loading, isPositioned, jumpToResumeVerse]);

    const renderItem = useCallback(({ item, index }: { item: Verse; index: number }) => {
        const marker = markers[item.verse_number];

        return (
            <View onLayout={resumeIndex > 0 && index === resumeIndex ? jumpToResumeVerse : undefined}>
                {marker && <VerseMarker type={marker.type} value={marker.value} />}
                <VerseItem
                    verse={item}
                    onPressTafsir={handlePressTafsir}
                />
            </View>
        );
    }, [markers, handlePressTafsir, resumeIndex, jumpToResumeVerse]);

    // Verses already written to reading_history during this visit (avoids one INSERT per scroll event)
    const recordedVerses = useRef(new Set<number>());

    // Every verse visible on screen counts as read, not only the top one: otherwise the last
    // verses of a surah never reach the top of the screen and are never recorded.
    // `primary` = the normal viewability rule; it also drives position, progress and lastRead.
    const handleViewable = (viewableItems: ViewToken[], primary: boolean) => {
        // While resuming, the hidden list still reports the top verses before the jump: ignore them
        if (!positionedRef.current) return;

        const visible = viewableItems
            .map(token => (token.item as Verse)?.verse_number)
            .filter((n): n is number => typeof n === 'number');
        if (visible.length === 0) return;

        const firstVisible = Math.min(...visible);

        if (primary) {
            setCurrentVerse(firstVisible);
            setLastVisibleVerse(Math.max(...visible));
        }

        if (primary) {
            setLastRead({
                surahId,
                verseNumber: firstVisible,
                timestamp: Date.now(),
                surahName
            });
        }

        const newVerses = visible.filter(n => !recordedVerses.current.has(n));
        if (newVerses.length > 0) {
            newVerses.forEach(n => recordedVerses.current.add(n));
            recordVersesRead(surahId, newVerses).catch(e => console.error('Failed to record verses', e));
        }
    };

    // FlatList forbids changing these callbacks after mount, so they stay stable
    // and always call the latest handleViewable through a ref.
    const handleViewableRef = useRef(handleViewable);
    handleViewableRef.current = handleViewable;

    const viewabilityConfigCallbackPairs = useRef([
        {
            // Normal verses: counted once half of the verse is on screen
            viewabilityConfig: { itemVisiblePercentThreshold: 50 },
            onViewableItemsChanged: ({ viewableItems }: { viewableItems: ViewToken[] }) =>
                handleViewableRef.current(viewableItems, true),
        },
        {
            // Very long verses (taller than two screens) can never be 50% visible:
            // count them when they fill most of the screen
            viewabilityConfig: { viewAreaCoveragePercentThreshold: 60 },
            onViewableItemsChanged: ({ viewableItems }: { viewableItems: ViewToken[] }) =>
                handleViewableRef.current(viewableItems, false),
        },
    ]).current;

    const toggleControls = useCallback(() => {
        // Only toggle if not scrolling
        if (!isScrolling.current) {
            setShowControls(prev => !prev);
        }
    }, []);

    const handleScrollBegin = useCallback(() => {
        isScrolling.current = true;
    }, []);

    const handleScrollEnd = useCallback(() => {
        // Small delay to prevent tap detection right after scroll
        setTimeout(() => {
            isScrolling.current = false;
        }, 150);
    }, []);

    // Touch handling for tap-to-show controls
    const touchStartTime = useRef(0);
    const touchStartY = useRef(0);

    const handleTouchStart = useCallback((e: any) => {
        touchStartTime.current = Date.now();
        touchStartY.current = e.nativeEvent.pageY;
    }, []);

    const handleTouchEnd = useCallback((e: any) => {
        const touchDuration = Date.now() - touchStartTime.current;
        const touchDistance = Math.abs(e.nativeEvent.pageY - touchStartY.current);

        // Only toggle if it's a quick tap (< 200ms) with minimal movement (< 10px)
        if (touchDuration < 200 && touchDistance < 10 && !isScrolling.current) {
            setShowControls(prev => !prev);
        }
    }, []);

    if (loading) {
        return (
            <View style={[styles.container, styles.center, { backgroundColor: theme.background }]}>
                <ActivityIndicator size="large" color={theme.primary} />
            </View>
        );
    }

    return (
        // Top inset from safe-area-context: React Native's SafeAreaView is iOS-only, so on Android
        // (edge-to-edge) the verses used to scroll under the status bar
        <View style={[styles.container, { backgroundColor: theme.background, paddingTop: insets.top }]}>

            {/* Main content - always full screen */}
            <View
                style={styles.listContainer}
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
            >
                <FlatList
                    ref={listRef}
                    data={verses}
                    renderItem={renderItem}
                    keyExtractor={(item) => item.id.toString()}
                    contentContainerStyle={{ paddingBottom: 100 }}
                    showsVerticalScrollIndicator={false}
                    style={isPositioned ? undefined : styles.hiddenList}
                    // On resume, render every verse up to the saved one in the first pass (see jumpToResumeVerse)
                    initialNumToRender={resumeIndex > 0 ? resumeIndex + 1 + RESUME_EXTRA_VERSES : 15}
                    maxToRenderPerBatch={10}
                    windowSize={7}
                    removeClippedSubviews={true}
                    updateCellsBatchingPeriod={50}
                    onScrollToIndexFailed={(info) => {
                        // Should not happen (the target is measured before jumping): estimate, then retry
                        listRef.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: false });
                        setTimeout(() => {
                            try {
                                listRef.current?.scrollToIndex({ index: info.index, animated: false });
                            } catch (e) {
                                console.warn('scrollToIndex retry failed', e);
                            }
                        }, 100);
                    }}
                    viewabilityConfigCallbackPairs={viewabilityConfigCallbackPairs}
                    onScrollBeginDrag={handleScrollBegin}
                    onScrollEndDrag={handleScrollEnd}
                    onMomentumScrollBegin={handleScrollBegin}
                    onMomentumScrollEnd={handleScrollEnd}
                    ListEmptyComponent={() => (
                        <View style={{ padding: 40, alignItems: 'center', justifyContent: 'center', flex: 1 }}>
                            <Text style={{ color: theme.text, textAlign: 'center', fontSize: 16 }}>
                                ⚠️ Les versets de cette sourate ne sont pas encore disponibles dans cette version de démonstration.
                            </Text>
                            <Text style={{ color: theme.secondary, textAlign: 'center', marginTop: 10 }}>
                                Essayez les sourates 1, 112, 113 ou 114.
                            </Text>
                        </View>
                    )}
                    ListHeaderComponent={() => surahId !== 9 ? (
                        <View style={[styles.bismillahContainer, { borderBottomColor: theme.border }]}>
                            <Text style={[styles.bismillahText, { color: theme.arabicText }]}>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</Text>
                            <Text style={[styles.bismillahFrench, { color: theme.secondary }]}>Au nom d'Allah, le Tout Miséricordieux, le Très Miséricordieux</Text>
                        </View>
                    ) : null}
                    ListFooterComponent={() => surahId < 114 ? (
                        <TouchableOpacity
                            style={[styles.nextSurahButton, { backgroundColor: theme.primary }]}
                            onPress={() => navigation.replace('Reader', { surahId: surahId + 1 })}
                        >
                            <Text style={styles.nextSurahText}>Sourate Suivante →</Text>
                        </TouchableOpacity>
                    ) : null}
                />
                {!isPositioned && (
                    <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
                        <ActivityIndicator size="large" color={theme.primary} />
                    </View>
                )}
            </View>

            {/* Header Overlay - Back button + Surah Title */}
            {showControls && (
                <Pressable
                    style={[
                        styles.headerOverlay,
                        {
                            backgroundColor: (themeMode === 'sepia' ? '#F0EAD6' : theme.background) + 'F0',
                            paddingTop: insets.top + 10 // Dynamic status bar padding
                        }
                    ]}
                    onPress={toggleControls}
                >
                    <View style={styles.headerRow}>
                        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                            <Text style={[styles.backButtonText, { color: theme.primary }]}>← Retour</Text>
                        </TouchableOpacity>
                        <Text style={[styles.headerTitle, { color: theme.primary }]}>{surahName || `Sourate ${surahId}`}</Text>
                        <View style={styles.headerSpacer} />
                    </View>
                </Pressable>
            )}

            {/* Progress Bar Overlay */}
            {showControls && verses.length > 0 && (
                <Pressable
                    style={[
                        styles.progressOverlay,
                        { paddingBottom: insets.bottom > 20 ? insets.bottom : 20 }
                    ]}
                    onPress={toggleControls}
                >
                    <ReadingProgress
                        surahId={surahId}
                        currentVerse={currentVerse}
                        lastVisibleVerse={lastVisibleVerse}
                        totalVerses={verses.length}
                        theme={theme}
                    />
                </Pressable>
            )}

            {/* Tafsir Bottom Sheet (Modal for MVP) */}
            <Modal
                visible={!!selectedTafsirVerse}
                transparent={true}
                animationType="slide"
                onRequestClose={() => setSelectedTafsirVerse(null)}
            >
                <View style={styles.modalOverlay}>
                    <TouchableOpacity style={styles.modalBackdrop} onPress={() => setSelectedTafsirVerse(null)} />
                    <View style={[styles.modalContent, { backgroundColor: theme.background === '#000000' ? '#1E1E1E' : '#FFFFFF' }]}>
                        <View style={styles.modalHeader}>
                            <Text style={[styles.modalTitle, { color: theme.text }]}>
                                Tafsir - Verset {selectedTafsirVerse?.verse_number}
                            </Text>
                            <TouchableOpacity onPress={() => setSelectedTafsirVerse(null)}>
                                <Text style={{ color: theme.secondary, fontSize: 18 }}>✕</Text>
                            </TouchableOpacity>
                        </View>
                        <ScrollView>
                            <Text style={[styles.tafsirText, { color: theme.text }]}>
                                {selectedTafsirVerse?.tafsir_text}
                            </Text>
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* Audio Player Mini Bar could go here */}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    center: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    // Still laid out (so verse heights get measured) but invisible until the resume jump is done
    hiddenList: {
        opacity: 0,
    },
    controls: {
        padding: 16,
        borderBottomWidth: 1,
        elevation: 2,
        zIndex: 10,
    },
    headerOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        paddingTop: 55,
        paddingBottom: 12,
        paddingHorizontal: 16,
        zIndex: 100,
        elevation: 10,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        textAlign: 'center',
        flex: 1,
    },
    headerSpacer: {
        width: 70, // Same width as back button for centering
    },
    progressOverlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        elevation: 10,
    },
    tapOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 50,
    },
    topTapZone: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 80,
        zIndex: 50,
    },
    bottomTapZone: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 80,
        zIndex: 50,
    },
    backButton: {
        paddingVertical: 4,
        width: 70,
    },
    backButtonText: {
        fontSize: 16,
        fontWeight: '600',
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 12,
        textAlign: 'center',
    },
    toggles: {
        flexDirection: 'row',
    },
    pill: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        marginRight: 8,
    },
    pillText: {
        color: '#FFF',
        fontWeight: '600',
        fontSize: 12,
    },
    listContainer: {
        flex: 1,
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    modalBackdrop: {
        flex: 1,
    },
    modalContent: {
        height: '40%',
        padding: 20,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 5,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 16,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    tafsirText: {
        fontSize: 16,
        lineHeight: 24,
    },
    bismillahContainer: {
        paddingVertical: 24,
        paddingHorizontal: 16,
        alignItems: 'center',
        borderBottomWidth: 1,
    },
    bismillahText: {
        fontSize: 28,
        fontFamily: 'System',
        textAlign: 'center',
    },
    bismillahFrench: {
        fontSize: 14,
        fontStyle: 'italic',
        textAlign: 'center',
        marginTop: 8,
    },
    nextSurahButton: {
        margin: 20,
        paddingVertical: 16,
        paddingHorizontal: 24,
        borderRadius: 12,
        alignItems: 'center',
    },
    nextSurahText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
});

export default ReaderScreen;
