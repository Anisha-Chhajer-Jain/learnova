import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import colors, { radius, spacing } from '../../constants/theme';
import useResponsive from '../../hooks/useResponsive';
import ScreenHeader from '../../components/ScreenHeader';
import Card from '../../components/common/Card';
import CustomButton from '../../src/components/CustomButton';
import aiService from '../../services/aiService';

export default function LectureSummarizerScreen() {
  const { horizontalPadding, centeredContainer } = useResponsive();

  const [transcript, setTranscript] = useState('In today\'s lecture we reviewed Amdahl\'s law. Remember that speedup is strictly limited by the sequential fraction of a program. If 20% of code cannot run in parallel, your maximum theoretical speedup is 5x regardless of how many cores you add.');
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSummarize = async () => {
    if (!transcript.trim()) return;
    setLoading(true);
    setSummary(null);
    try {
      const res = await aiService.summarizeLecture({ transcript: transcript.trim() });
      setSummary(res);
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
          eyebrow="Audio & Text Summaries"
          title="Lecture Summarizer"
          description="Convert audio transcripts and professor notes into concise exam takeaways."
          showBack
        />

        <Card elevation="sm" style={styles.card}>
          <Text style={styles.label}>LECTURE TRANSCRIPT OR NOTES *</Text>
          <TextInput
            style={styles.textArea}
            value={transcript}
            onChangeText={setTranscript}
            multiline
            numberOfLines={5}
          />
          <CustomButton title="Generate Lecture Summary" onPress={handleSummarize} loading={loading} />
        </Card>

        {summary ? (
          <Card elevation="md" style={styles.summaryCard}>
            <Text style={styles.sumTitle}>{summary.title}</Text>

            <View style={styles.sec}>
              <Text style={styles.secHeading}>KEY TOPICS COVERED</Text>
              {summary.keyTopics?.map((t, idx) => (
                <Text key={idx} style={styles.itemText}>• {t}</Text>
              ))}
            </View>

            <View style={styles.sec}>
              <Text style={styles.secHeading}>PROFESSOR'S HIGHLIGHTS</Text>
              <Text style={styles.notesText}>{summary.notes}</Text>
            </View>

            <View style={styles.sec}>
              <Text style={styles.secHeading}>ACTION ITEMS BEFORE EXAM</Text>
              {summary.actionItems?.map((a, idx) => (
                <Text key={idx} style={styles.itemText}>✓ {a}</Text>
              ))}
            </View>
          </Card>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { paddingVertical: spacing.md },
  card: { padding: spacing.md, marginBottom: spacing.md },
  label: { fontSize: 11, fontWeight: '800', color: colors.muted, letterSpacing: 1.2, marginBottom: 6 },
  textArea: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, height: 110, textAlignVertical: 'top', color: colors.text, fontSize: 13, marginBottom: 12 },
  summaryCard: { padding: spacing.lg, gap: 12 },
  sumTitle: { fontSize: 16, fontWeight: '900', color: colors.text },
  sec: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8 },
  secHeading: { fontSize: 10, fontWeight: '800', color: colors.primary, letterSpacing: 1.2, marginBottom: 4 },
  itemText: { fontSize: 13, color: colors.text, lineHeight: 19 },
  notesText: { fontSize: 13, color: colors.text, lineHeight: 20 },
});
