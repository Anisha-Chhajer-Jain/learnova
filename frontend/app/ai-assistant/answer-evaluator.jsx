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

export default function AnswerEvaluatorScreen() {
  const { horizontalPadding, centeredContainer } = useResponsive();

  const [question, setQuestion] = useState('Explain the differences between processes and threads.');
  const [answer, setAnswer] = useState('A process is an executing program with its own memory space. A thread is a lightweight unit of execution within a process that shares memory with other threads.');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleEvaluate = async () => {
    if (!question.trim() || !answer.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await aiService.evaluateAnswer({
        question: question.trim(),
        studentAnswer: answer.trim(),
      });
      setResult(res);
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
          eyebrow="Rubric Grading"
          title="AI Answer Evaluator"
          description="Submit written answers for comprehensive feedback, missing points & model answers."
          showBack
        />

        <Card elevation="sm" style={styles.formCard}>
          <Text style={styles.label}>EXAM QUESTION *</Text>
          <TextInput
            style={styles.input}
            value={question}
            onChangeText={setQuestion}
          />

          <Text style={styles.label}>YOUR WRITTEN ANSWER *</Text>
          <TextInput
            style={styles.textArea}
            value={answer}
            onChangeText={setAnswer}
            multiline
            numberOfLines={4}
          />

          <CustomButton title="Evaluate My Answer" onPress={handleEvaluate} loading={loading} />
        </Card>

        {result ? (
          <Card elevation="md" style={styles.evalCard}>
            <View style={styles.scoreRow}>
              <View>
                <Text style={styles.scoreLabel}>ESTIMATED PERFORMANCE</Text>
                <Text style={styles.scoreText}>
                  {result.estimatedScore} / {result.maxScore}
                </Text>
              </View>
              <View style={styles.disclaimerPill}>
                <Text style={styles.disclaimerText}>AI Estimate</Text>
              </View>
            </View>

            {/* Strengths */}
            <View style={styles.section}>
              <Text style={styles.secTitle}>✓ Correct Points</Text>
              {result.correctPoints?.map((p, idx) => (
                <Text key={idx} style={styles.pointText}>• {p}</Text>
              ))}
            </View>

            {/* Missing */}
            <View style={styles.section}>
              <Text style={[styles.secTitle, { color: colors.warning }]}>⚠ Missing Concepts</Text>
              {result.missingConcepts?.map((m, idx) => (
                <Text key={idx} style={styles.pointText}>• {m}</Text>
              ))}
            </View>

            {/* Model answer */}
            <View style={styles.section}>
              <Text style={styles.secTitle}>★ Recommended Model Answer</Text>
              <Text style={styles.modelAnswerText}>{result.idealSampleAnswer}</Text>
            </View>

            <Text style={styles.footerDisclaimer}>{result.disclaimer}</Text>
          </Card>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { paddingVertical: spacing.md },
  formCard: { padding: spacing.md, marginBottom: spacing.md },
  label: { fontSize: 11, fontWeight: '800', color: colors.muted, letterSpacing: 1.2, marginBottom: 6 },
  input: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12, height: 44, color: colors.text, fontSize: 13, marginBottom: 10 },
  textArea: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, height: 90, textAlignVertical: 'top', color: colors.text, fontSize: 13, marginBottom: 12 },
  evalCard: { padding: spacing.lg, gap: 14 },
  scoreRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  scoreLabel: { fontSize: 10, fontWeight: '800', color: colors.muted, letterSpacing: 1 },
  scoreText: { fontSize: 24, fontWeight: '900', color: colors.primary, marginTop: 2 },
  disclaimerPill: { backgroundColor: colors.background, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full },
  disclaimerText: { fontSize: 11, color: colors.muted, fontWeight: '700' },
  section: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 },
  secTitle: { fontSize: 13, fontWeight: '800', color: colors.success, marginBottom: 6 },
  pointText: { fontSize: 13, color: colors.text, lineHeight: 19 },
  modelAnswerText: { fontSize: 13, color: colors.text, lineHeight: 20, fontStyle: 'italic', backgroundColor: colors.background, padding: 10, borderRadius: radius.md },
  footerDisclaimer: { fontSize: 10, color: colors.muted, textAlign: 'center', marginTop: 4 },
});
