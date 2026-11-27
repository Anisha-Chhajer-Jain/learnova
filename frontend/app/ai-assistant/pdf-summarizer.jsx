import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  Pressable,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { FontAwesome5 } from '@expo/vector-icons';
import colors, { radius, spacing } from '../../constants/theme';
import useResponsive from '../../hooks/useResponsive';
import ScreenHeader from '../../components/ScreenHeader';
import Card from '../../components/common/Card';
import CustomButton from '../../src/components/CustomButton';
import aiService from '../../services/aiService';

export default function PdfSummarizerScreen() {
  const params = useLocalSearchParams();
  const { horizontalPadding, centeredContainer } = useResponsive();

  const [pdfName, setPdfName] = useState(params.title || '');
  const [extractedText, setExtractedText] = useState('');
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(false);

  const handlePick = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
      });
      if (!result.canceled && result.assets?.[0]) {
        const file = result.assets[0];
        setPdfName(file.name);
        // Simulation of extracted text chunk
        setExtractedText(
          `Extracted text from ${file.name}: Process scheduling algorithms determine how CPU cycles are distributed among concurrent processes. The primary metrics evaluated include turnaround time, waiting time, and response time. Preemptive algorithms include Shortest Remaining Time First (SRTF) and Round Robin (RR), whereas First-Come First-Served (FCFS) and Non-preemptive SJF do not yield CPU execution prior to burst termination.`
        );
      }
    } catch {
      Alert.alert('Error', 'Could not open file picker');
    }
  };

  const handleSummarize = async () => {
    const textToSummarize = extractedText || pdfName;
    if (!textToSummarize.trim()) {
      Alert.alert('Missing Input', 'Please upload a PDF or enter text to summarize.');
      return;
    }
    setLoading(true);
    setSummary('');
    try {
      const res = await aiService.summarizeText(textToSummarize);
      setSummary(res);
    } catch {
      Alert.alert('Error', 'Summarization failed');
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
          eyebrow="Smart Reading"
          title="PDF Summarizer"
          description="Extract key concepts, definitions, and high-yield exam takeaways from lecture slides."
          showBack
        />

        {/* Upload Action */}
        <Card elevation="sm" style={styles.uploadCard}>
          <Pressable onPress={handlePick} style={styles.uploadBtn}>
            <FontAwesome5 name="file-pdf" size={32} color={colors.danger} />
            <Text style={styles.uploadTitle}>
              {pdfName ? pdfName : 'Tap to Upload PDF Document'}
            </Text>
            <Text style={styles.uploadSub}>Supports slides, syllabus & textbook chapters</Text>
          </Pressable>

          {extractedText ? (
            <View style={styles.previewBox}>
              <Text style={styles.previewLabel}>DOCUMENT PREVIEW</Text>
              <TextInput
                style={styles.previewText}
                value={extractedText}
                onChangeText={setExtractedText}
                multiline
                numberOfLines={3}
              />
            </View>
          ) : null}

          <CustomButton
            title="Generate AI Summary"
            onPress={handleSummarize}
            loading={loading}
            style={{ marginTop: 14 }}
          />
        </Card>

        {/* Summary Output */}
        {summary ? (
          <Card elevation="md" style={styles.summaryCard}>
            <View style={styles.summaryHeader}>
              <FontAwesome5 name="align-left" size={14} color={colors.primary} />
              <Text style={styles.summaryHeading}>EXECUTIVE AI SUMMARY</Text>
            </View>
            <Text style={styles.summaryBody}>{summary}</Text>
          </Card>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { paddingVertical: spacing.md },
  uploadCard: { padding: spacing.lg, marginBottom: spacing.md },
  uploadBtn: {
    alignItems: 'center',
    padding: spacing.lg,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
    borderRadius: radius.lg,
    backgroundColor: colors.background,
  },
  uploadTitle: { fontSize: 14, fontWeight: '800', color: colors.text, marginTop: 10 },
  uploadSub: { fontSize: 11, color: colors.muted, marginTop: 2 },
  previewBox: { marginTop: 12 },
  previewLabel: { fontSize: 10, fontWeight: '800', color: colors.muted, letterSpacing: 1.2 },
  previewText: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: 10,
    fontSize: 12,
    color: colors.text,
    lineHeight: 18,
    marginTop: 4,
  },
  summaryCard: { padding: spacing.lg, marginBottom: spacing.lg },
  summaryHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  summaryHeading: { fontSize: 11, fontWeight: '800', color: colors.primary, letterSpacing: 1.2 },
  summaryBody: { fontSize: 14, lineHeight: 22, color: colors.text },
});
