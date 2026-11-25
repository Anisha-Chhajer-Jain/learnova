import { SafeAreaView, StyleSheet, Text, View, Pressable, FlatList } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import ScreenHeader from '../components/ScreenHeader';
import colors from '../theme/colors';

const FEATURES = [
  { key: 'Camera', title: 'Camera – Scan handwritten notes', detail: 'Capture notes with your device camera' },
  { key: 'Clipboard', title: 'Clipboard – Copy & paste', detail: 'Copy study text to/from device clipboard' },
  { key: 'Share', title: 'Share – Native share sheet', detail: 'Share notes, summaries, plans' },
  { key: 'Contacts', title: 'Contacts – Study buddies', detail: 'Select contacts to share resources' },
  { key: 'Location', title: 'Location – Nearby study places', detail: 'Find libraries and study spots' },
];

export default function DeviceFeaturesScreen() {
  const navigation = useNavigation();

  const renderItem = ({ item }) => (
    <Pressable
      accessibilityRole="button"
      style={styles.card}
      onPress={() => navigation.navigate(item.key)}
    >
      <View style={styles.textWrapper}>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.detail}>{item.detail}</Text>
      </View>
      <Text style={styles.arrow}>›</Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader
        eyebrow="Device tools"
        title="Device Features"
        description="Quick access to native capabilities integrated in Learnova."
      />
      <FlatList
        data={FEATURES}
        keyExtractor={(i) => i.key}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  list: { padding: 20, gap: 12 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  textWrapper: { flex: 1 },
  title: { color: colors.text, fontSize: 14, fontWeight: '800' },
  detail: { color: colors.muted, fontSize: 12, marginTop: 4 },
  arrow: { color: colors.primary, fontSize: 20 },
});