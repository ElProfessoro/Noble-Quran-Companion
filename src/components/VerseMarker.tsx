import { View, Text, StyleSheet } from 'react-native';
import { themes } from '../constants/theme';
import { useSettingsStore } from '../store/settingsStore';

interface VerseMarkerProps {
    type: 'juz' | 'hizb';
    value: number;
}

export const VerseMarker: React.FC<VerseMarkerProps> = ({ type, value }) => {
    const themeMode = useSettingsStore((state) => state.theme);
    const theme = themes[themeMode];

    const label = type === 'juz' ? `Juz ${value}` : `Hizb ${value}`;
    const arabicLabel = type === 'juz' ? `الجزء ${value}` : `الحزب ${value}`;

    // Color logic: Juz is Gold/Yellow, Hizb is Green/Emerald? Or both same?
    // Let's use Theme Primary for Juz, and Secondary for Hizb to distinguish?
    // Or: Juz = Prominent, Hizb = Subtle.

    const isJuz = type === 'juz';
    const backgroundColor = isJuz ? theme.primary : theme.secondary;
    const textColor = themeMode === 'oled' ? '#000' : '#FFF';

    return (
        <View style={[styles.container, { borderColor: theme.border }]}>
            <View style={[styles.badge, { backgroundColor }]}>
                <Text style={[styles.text, { color: textColor }]}>
                    {label} • {arabicLabel}
                </Text>
            </View>
            <View style={[styles.line, { backgroundColor: theme.border }]} />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginVertical: 15,
        paddingHorizontal: 20,
        width: '100%',
    },
    badge: {
        paddingHorizontal: 16,
        paddingVertical: 6,
        borderRadius: 20,
        zIndex: 1,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 2,
    },
    text: {
        fontSize: 14,
        fontWeight: 'bold',
        fontFamily: 'Amiri-Regular', // Assuming font exists, or system default
    },
    line: {
        position: 'absolute',
        left: 20,
        right: 20,
        height: 1,
        zIndex: 0,
    },
});
