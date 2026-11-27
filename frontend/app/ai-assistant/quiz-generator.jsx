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
import { FontAwesome5 } from '@expo/vector-icons';
import colors, { radius, spacing } from '../../constants/theme';
import useResponsive from '../../hooks/useResponsive';
import ScreenHeader from '../../components/ScreenHeader';
import Card from '../../components/common/Card';
import CustomButton from '../../src/components/CustomButton';
import aiService from '../../services/aiService';
import quizService from '../../services/quizService';
import { useAuth } from '../../context/AuthContext';

export default function QuizGeneratorScreen() {
  const { user } = useAuth();
  const { horizontalPadding, centeredContainer } = useResponsive();

  const [topic, setTopic] = useState('Binary Search Trees');
  const [difficulty, setDifficulty] = useState('medium');
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [showResults, setShowResults] = useState(false);
  const [score, setScore] = useState(0);
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    if (!topic.trim()) return;
    setLoading(true);
    setQuestions([]);
    setSelectedAnswers({});
    setShowResults(false);
    setCurrentIndex(0);

    try {
      const qList = await aiService.generateQuiz({ topic: topic.trim(), count: 4, difficulty });
      setQuestions(qList);

      // Save quiz template in database
      await quizService.saveQuiz({
        title: `${topic} Quiz`,
        topic,
        difficulty,
        questions: qList,
        userId: user?.id || user?._id || 'workspace',
      });
    } catch {
      Alert.alert('Error', 'Failed to generate quiz');
    } finally {
      setLoading(false);
    }
  };

  const selectOption = (optIdx) => {
    if (showResults) return;
    setSelectedAnswers((prev) => ({
      ...prev,
      [currentIndex]: optIdx,
    }));
  };

  const handleFinish = async () => {
    let finalScore = 0;
    questions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correctIndex) {
        finalScore += 1;
      }
    });
    setScore(finalScore);
    setShowResults(true);

    // Save actual attempt to DB for real analytics!
    await quizService.recordAttempt({
      quizTitle: `${topic} Quiz`,
      subject: 'Computer Science',
      score: finalScore,
      totalQuestions: questions.length,
      userId: user?.id || user?._id || 'workspace',
    });
  };

  const currentQ = questions[currentIndex];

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
          eyebrow="Active Recall"
          title="AI Quiz Generator"
          description="Test your knowledge with AI-crafted MCQs and instant explanations."
          showBack
        />

        {/* Generator Controls */}
        <Card elevation="sm" style={styles.configCard}>
          <Text style={styles.label}>QUIZ TOPIC *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Deadlocks & Concurrency"
            placeholderTextColor={colors.muted}
            value={topic}
            onChangeText={setTopic}
          />

          <View style={styles.diffRow}>
            {['easy', 'medium', 'hard'].map((d) => (
              <Pressable
                key={d}
                onPress={() => setDifficulty(d)}
                style={[styles.diffBtn, difficulty === d && styles.diffBtnActive]}
              >
                <Text style={[styles.diffText, difficulty === d && styles.diffTextActive]}>
                  {d.toUpperCase()}
                </Text>
              </Pressable>
            ))}
          </View>

          <CustomButton
            title="Generate New Quiz"
            onPress={handleGenerate}
            loading={loading}
            style={{ marginTop: 10 }}
          />
        </Card>

        {/* Interactive Quiz Area */}
        {questions.length > 0 && currentQ ? (
          <Card elevation="md" style={styles.quizCard}>
            <View style={styles.quizHeader}>
              <Text style={styles.progressText}>
                Question {currentIndex + 1} of {questions.length}
              </Text>
              <Text style={styles.diffBadge}>{difficulty.toUpperCase()}</Text>
            </View>

            <Text style={styles.questionText}>{currentQ.question}</Text>

            {/* Options */}
            <View style={styles.optionsWrap}>
              {currentQ.options.map((opt, oIdx) => {
                const isSelected = selectedAnswers[currentIndex] === oIdx;
                const isCorrect = currentQ.correctIndex === oIdx;

                let btnStyle = styles.optionBtn;
                let textStyle = styles.optionText;

                if (showResults) {
                  if (isCorrect) {
                    btnStyle = [styles.optionBtn, styles.optionCorrect];
                    textStyle = [styles.optionText, styles.optionTextCorrect];
                  } else if (isSelected) {
                    btnStyle = [styles.optionBtn, styles.optionWrong];
                    textStyle = [styles.optionText, styles.optionTextWrong];
                  }
                } else if (isSelected) {
                  btnStyle = [styles.optionBtn, styles.optionSelected];
                  textStyle = [styles.optionText, styles.optionTextSelected];
                }

                return (
                  <Pressable
                    key={oIdx}
                    onPress={() => selectOption(oIdx)}
                    style={btnStyle}
                  >
                    <Text style={styles.optionLetter}>
                      {String.fromCharCode(65 + oIdx)}.
                    </Text>
                    <Text style={textStyle}>{opt}</Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Explanation when submitted */}
            {showResults ? (
              <View style={styles.explanationBox}>
                <Text style={styles.explTitle}>EXPLANATION</Text>
                <Text style={styles.explText}>{currentQ.explanation}</Text>
              </View>
            ) : null}

            {/* Navigation buttons */}
            <View style={styles.navRow}>
              <Pressable
                onPress={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                disabled={currentIndex === 0}
                style={[styles.pageBtn, currentIndex === 0 && { opacity: 0.4 }]}
              >
                <FontAwesome5 name="arrow-left" size={12} color={colors.primary} />
                <Text style={styles.pageBtnText}>Previous</Text>
              </Pressable>

              {currentIndex < questions.length - 1 ? (
                <Pressable
                  onPress={() => setCurrentIndex((prev) => prev + 1)}
                  style={styles.pageBtn}
                >
                  <Text style={styles.pageBtnText}>Next</Text>
                  <FontAwesome5 name="arrow-right" size={12} color={colors.primary} />
                </Pressable>
              ) : !showResults ? (
                <Pressable onPress={handleFinish} style={styles.submitBtn}>
                  <Text style={styles.submitText}>Submit Quiz</Text>
                </Pressable>
              ) : null}
            </View>
          </Card>
        ) : null}

        {/* Results Banner */}
        {showResults ? (
          <Card elevation="md" style={styles.resultCard}>
            <FontAwesome5 name="trophy" size={32} color={colors.gold} />
            <Text style={styles.resultTitle}>Quiz Completed!</Text>
            <Text style={styles.resultScore}>
              Score: {score} / {questions.length} ({Math.round((score / questions.length) * 100)}%)
            </Text>
            <Text style={styles.resultSub}>
              Attempt recorded! View your detailed trends in the Progress Dashboard.
            </Text>
          </Card>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { paddingVertical: spacing.md },
  configCard: { padding: spacing.md, marginBottom: spacing.md },
  label: { fontSize: 11, fontWeight: '800', color: colors.muted, letterSpacing: 1.2, marginBottom: 6 },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    height: 44,
    color: colors.text,
    fontSize: 14,
    marginBottom: 10,
  },
  diffRow: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  diffBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  diffBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  diffText: { fontSize: 11, fontWeight: '800', color: colors.muted },
  diffTextActive: { color: '#fff' },
  quizCard: { padding: spacing.lg, marginBottom: spacing.md },
  quizHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  progressText: { fontSize: 12, fontWeight: '700', color: colors.muted },
  diffBadge: { fontSize: 11, fontWeight: '800', color: colors.primary },
  questionText: { fontSize: 16, fontWeight: '800', color: colors.text, lineHeight: 22, marginBottom: 16 },
  optionsWrap: { gap: 10, marginBottom: 16 },
  optionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    gap: 8,
  },
  optionSelected: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  optionCorrect: { borderColor: colors.success, backgroundColor: colors.successLight },
  optionWrong: { borderColor: colors.danger, backgroundColor: colors.dangerLight },
  optionLetter: { fontSize: 13, fontWeight: '800', color: colors.muted },
  optionText: { fontSize: 13, color: colors.text, flex: 1 },
  optionTextSelected: { fontWeight: '700', color: colors.primary },
  optionTextCorrect: { fontWeight: '800', color: colors.success },
  optionTextWrong: { fontWeight: '700', color: colors.danger },
  explanationBox: {
    backgroundColor: colors.background,
    padding: 12,
    borderRadius: radius.md,
    marginBottom: 14,
  },
  explTitle: { fontSize: 10, fontWeight: '800', color: colors.primary, letterSpacing: 1.2, marginBottom: 4 },
  explText: { fontSize: 12, color: colors.text, lineHeight: 18 },
  navRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pageBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8 },
  pageBtnText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  submitBtn: {
    backgroundColor: colors.success,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radius.full,
  },
  submitText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  resultCard: { padding: spacing.xl, alignItems: 'center', marginBottom: spacing.lg, gap: 8 },
  resultTitle: { fontSize: 18, fontWeight: '900', color: colors.text },
  resultScore: { fontSize: 16, fontWeight: '800', color: colors.primary },
  resultSub: { fontSize: 12, color: colors.muted, textAlign: 'center' },
});
