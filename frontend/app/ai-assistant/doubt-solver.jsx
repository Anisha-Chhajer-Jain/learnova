import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import colors, { radius, spacing } from '../../constants/theme';
import useResponsive from '../../hooks/useResponsive';
import ScreenHeader from '../../components/ScreenHeader';
import Card from '../../components/common/Card';
import CustomButton from '../../src/components/CustomButton';
import aiService from '../../services/aiService';

export default function DoubtSolverScreen() {
  const { horizontalPadding, centeredContainer } = useResponsive();

  const [doubtText, setDoubtText] = useState('');
  const [mode, setMode] = useState('detailed'); // 'simple' | 'detailed'
  const [solution, setSolution] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSolve = async () => {
    if (!doubtText.trim()) return;
    setLoading(true);
    setSolution('');
    try {
      const res = await aiService.solveDoubt(doubtText.trim(), mode);
      setSolution(res);
    } catch {
      setSolution('Failed to solve doubt. Please check connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingHorizontal: horizontalPadding },
          centeredContainer,
        ]}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          eyebrow="Instant Academic Help"
          title="AI Doubt Solver"
          description="Type any homework question or theoretical doubt for step-by-step clarity."
          showBack
        />

        {/* Input Card */}
        <Card elevation="sm" style={styles.inputCard}>
          <Text style={styles.label}>ENTER YOUR ACADEMIC DOUBT</Text>
          <TextInput
            style={styles.textArea}
            placeholder="e.g. Why does QuickSort have an O(n^2) worst case while MergeSort is O(n log n)?"
            placeholderTextColor={colors.muted}
            value={doubtText}
            onChangeText={setDoubtText}
            multiline
            numberOfLines={4}
          />

          <Text style={styles.label}>EXPLANATION STYLE</Text>
          <View style={styles.modeRow}>
            <Pressable
              onPress={() => setMode('simple')}
              style={[styles.modeChip, mode === 'simple' && styles.modeChipActive]}
            >
              <FontAwesome5
                name="feather"
                size={12}
                color={mode === 'simple' ? '#fff' : colors.muted}
              />
              <Text style={[styles.modeText, mode === 'simple' && styles.modeTextActive]}>
                Simple & Intuitive (ELI5)
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setMode('detailed')}
              style={[styles.modeChip, mode === 'detailed' && styles.modeChipActive]}
            >
              <FontAwesome5
                name="list-ol"
                size={12}
                color={mode === 'detailed' ? '#fff' : colors.muted}
              />
              <Text style={[styles.modeText, mode === 'detailed' && styles.modeTextActive]}>
                Detailed Step-by-Step
              </Text>
            </Pressable>
          </View>

          <CustomButton
            title="Solve My Doubt"
            onPress={handleSolve}
            loading={loading}
            style={{ marginTop: 14 }}
          />
        </Card>

        {/* Solution Card */}
        {solution ? (
          <Card elevation="md" style={styles.solutionCard}>
            <View style={styles.solutionHeader}>
              <View style={styles.solutionTag}>
                <FontAwesome5 name="check-circle" size={13} color={colors.success} />
                <Text style={styles.solutionTagText}>AI TUTOR EXPLANATION</Text>
              </View>
            </View>
            <Text style={styles.solutionBody}>{solution}</Text>
          </Card>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { paddingVertical: spacing.md },
  inputCard: { padding: spacing.md, marginBottom: spacing.md },
  label: { fontSize: 11, fontWeight: '800', color: colors.muted, letterSpacing: 1.2, marginBottom: 6 },
  textArea: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 12,
    height: 100,
    textAlignVertical: 'top',
    fontSize: 14,
    color: colors.text,
    marginBottom: 12,
  },
  modeRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  modeChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  modeChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  modeText: { fontSize: 11, fontWeight: '700', color: colors.muted },
  modeTextActive: { color: '#fff' },
  solutionCard: { padding: spacing.lg, marginBottom: spacing.lg },
  solutionHeader: { marginBottom: 12 },
  solutionTag: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  solutionTagText: { fontSize: 11, fontWeight: '800', color: colors.success },
  solutionBody: { fontSize: 14, lineHeight: 22, color: colors.text },
});
