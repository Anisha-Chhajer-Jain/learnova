import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import colors, { radius, spacing } from '../../constants/theme';
import useResponsive from '../../hooks/useResponsive';
import ScreenHeader from '../../components/ScreenHeader';
import Card from '../../components/common/Card';
import CustomButton from '../../src/components/CustomButton';

const MOCK_QUESTIONS = [
  {
    q: 'Which scheduling algorithm guarantees minimum average waiting time for a set of stationary processes?',
    options: ['First Come First Served (FCFS)', 'Shortest Job First (SJF)', 'Priority Scheduling', 'Round Robin with q=1'],
    correct: 1,
  },
  {
    q: 'What is the necessary condition for a deadlock to occur in an operating system?',
    options: ['Mutual Exclusion', 'Hold and Wait', 'No Preemption & Circular Wait', 'All of the above'],
    correct: 3,
  },
  {
    q: 'In virtual memory systems, what does thrashing refer to?',
    options: ['CPU executing faster than I/O', 'High page fault rate where system spends more time paging than executing', 'RAM overflowing to ROM', 'Disk corruption during write'],
    correct: 1,
  },
];

export default function MockTestsScreen() {
  const { horizontalPadding, centeredContainer } = useResponsive();

  const [active, setActive] = useState(false);
  const [timeLeft, setTimeLeft] = useState(300); // 5 mins
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!active || submitted) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setSubmitted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [active, submitted]);

  const startTest = () => {
    setActive(true);
    setSubmitted(false);
    setTimeLeft(300);
    setCurrentIndex(0);
    setAnswers({});
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  const currentQ = MOCK_QUESTIONS[currentIndex];

  let score = 0;
  MOCK_QUESTIONS.forEach((q, idx) => {
    if (answers[idx] === q.correct) score += 1;
  });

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
          eyebrow="Exam Simulation"
          title="AI Mock Tests"
          description="Timed test mode with question jumps, scoring, and instant explanations."
          showBack
        />

        {!active ? (
          <Card elevation="sm" style={styles.introCard}>
            <View style={styles.iconCircle}>
              <FontAwesome5 name="stopwatch" size={32} color={colors.primary} />
            </View>
            <Text style={styles.introTitle}>Operating Systems Midterm Mock</Text>
            <Text style={styles.introSub}>3 Questions • 5 Minutes • Real Exam Timer</Text>
            <CustomButton title="Start Timed Mock Exam" onPress={startTest} style={{ marginTop: 14 }} />
          </Card>
        ) : (
          <View style={{ gap: 12 }}>
            {/* Top Timer Bar */}
            <View style={styles.timerBar}>
              <Text style={styles.qCount}>Question {currentIndex + 1} of {MOCK_QUESTIONS.length}</Text>
              <View style={styles.timerPill}>
                <FontAwesome5 name="clock" size={12} color={timeLeft < 60 ? colors.danger : colors.primary} />
                <Text style={[styles.timerText, timeLeft < 60 && { color: colors.danger }]}>
                  {minutes}:{seconds < 10 ? `0${seconds}` : seconds}
                </Text>
              </View>
            </View>

            {/* Question Card */}
            <Card elevation="md" style={styles.qCard}>
              <Text style={styles.qText}>{currentQ.q}</Text>

              <View style={styles.optList}>
                {currentQ.options.map((opt, oIdx) => {
                  const isSelected = answers[currentIndex] === oIdx;
                  const isCorrect = currentQ.correct === oIdx;
                  return (
                    <Pressable
                      key={oIdx}
                      onPress={() => {
                        if (!submitted) setAnswers({ ...answers, [currentIndex]: oIdx });
                      }}
                      style={[
                        styles.optBtn,
                        isSelected && styles.optSelected,
                        submitted && isCorrect && styles.optCorrect,
                      ]}
                    >
                      <Text style={styles.optLetter}>{String.fromCharCode(65 + oIdx)}.</Text>
                      <Text style={styles.optText}>{opt}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.navRow}>
                <Pressable
                  onPress={() => setCurrentIndex((p) => Math.max(0, p - 1))}
                  disabled={currentIndex === 0}
                  style={[styles.btn, currentIndex === 0 && { opacity: 0.4 }]}
                >
                  <Text style={styles.btnText}>Prev</Text>
                </Pressable>

                {currentIndex < MOCK_QUESTIONS.length - 1 ? (
                  <Pressable
                    onPress={() => setCurrentIndex((p) => p + 1)}
                    style={styles.btn}
                  >
                    <Text style={styles.btnText}>Next</Text>
                  </Pressable>
                ) : !submitted ? (
                  <Pressable onPress={() => setSubmitted(true)} style={styles.submitBtn}>
                    <Text style={styles.submitText}>Submit Exam</Text>
                  </Pressable>
                ) : null}
              </View>
            </Card>

            {submitted ? (
              <Card elevation="sm" style={styles.scoreCard}>
                <Text style={styles.scoreTitle}>Mock Exam Score: {score} / {MOCK_QUESTIONS.length}</Text>
                <Text style={styles.scoreSub}>Review the green highlighted options for correct answers.</Text>
                <CustomButton title="Retake Mock Test" onPress={startTest} style={{ marginTop: 10 }} />
              </Card>
            ) : null}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { paddingVertical: spacing.md },
  introCard: { padding: spacing.xl, alignItems: 'center' },
  iconCircle: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  introTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
  introSub: { fontSize: 12, color: colors.muted, marginTop: 4 },
  timerBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  qCount: { fontSize: 13, fontWeight: '800', color: colors.text },
  timerPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surface, paddingHorizontal: 12, paddingVertical: 5, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border },
  timerText: { fontSize: 13, fontWeight: '800', color: colors.primary },
  qCard: { padding: spacing.lg },
  qText: { fontSize: 15, fontWeight: '800', color: colors.text, lineHeight: 22, marginBottom: 16 },
  optList: { gap: 10, marginBottom: 16 },
  optBtn: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: radius.md, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, gap: 10 },
  optSelected: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  optCorrect: { borderColor: colors.success, backgroundColor: colors.successLight },
  optLetter: { fontSize: 13, fontWeight: '800', color: colors.muted },
  optText: { fontSize: 13, color: colors.text, flex: 1 },
  navRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  btn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.md, backgroundColor: colors.background },
  btnText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  submitBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.full, backgroundColor: colors.success },
  submitText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  scoreCard: { padding: spacing.md, alignItems: 'center' },
  scoreTitle: { fontSize: 16, fontWeight: '900', color: colors.text },
  scoreSub: { fontSize: 12, color: colors.muted, marginTop: 4 },
});
