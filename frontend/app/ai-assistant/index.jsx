import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { FontAwesome5 } from '@expo/vector-icons';
import colors, { radius, spacing } from '../../constants/theme';
import useResponsive from '../../hooks/useResponsive';
import ScreenHeader from '../../components/ScreenHeader';
import Card from '../../components/common/Card';

export default function AiAssistantHub() {
  const router = useRouter();
  const { horizontalPadding, centeredContainer, scale } = useResponsive();

  const AI_TOOLS = [
    {
      title: 'AI Study Assistant',
      desc: 'Multi-turn academic tutor. Ask questions, clarify concepts & study smarter.',
      icon: 'robot',
      color: colors.primary,
      bg: colors.primaryLight,
      route: '/ai-assistant/study-assistant',
    },
    {
      title: 'AI Doubt Solver',
      desc: 'Get step-by-step solutions for complex homework and exam questions.',
      icon: 'question-circle',
      color: '#4285f4',
      bg: '#e8f0fe',
      route: '/ai-assistant/doubt-solver',
    },
    {
      title: 'PDF Summarizer',
      desc: 'Upload lecture slides or research PDFs for key points & definitions.',
      icon: 'file-pdf',
      color: colors.danger,
      bg: colors.dangerLight,
      route: '/ai-assistant/pdf-summarizer',
    },
    {
      title: 'AI Quiz Generator',
      desc: 'Generate multiple-choice quizzes with explanations and accuracy scoring.',
      icon: 'check-double',
      color: colors.warning,
      bg: colors.warningLight,
      route: '/ai-assistant/quiz-generator',
    },
    {
      title: 'AI Flashcards',
      desc: 'Interactive 3D flip-cards with spaced repetition difficulty ratings.',
      icon: 'layer-group',
      color: '#ec4899',
      bg: '#fdf2f8',
      route: '/ai-assistant/flashcards',
    },
    {
      title: 'Smart Revision',
      desc: 'Spaced repetition schedule tracking topics and next revision dates.',
      icon: 'history',
      color: '#10b981',
      bg: '#ecfdf5',
      route: '/ai-assistant/smart-revision',
    },
    {
      title: 'AI Notes Generator',
      desc: 'Create structured study notes with definitions, formulas & examples.',
      icon: 'sticky-note',
      color: '#8b5cf6',
      bg: '#ede9fe',
      route: '/ai-assistant/ai-notes',
    },
    {
      title: 'AI Learning Path',
      desc: 'Structured curriculum roadmap divided into modules & milestones.',
      icon: 'route',
      color: '#06b6d4',
      bg: '#ecfeff',
      route: '/ai-assistant/learning-path',
    },
    {
      title: 'AI Answer Evaluator',
      desc: 'Submit your answer for rubric scoring, missing concepts & model answer.',
      icon: 'clipboard-check',
      color: '#f97316',
      bg: '#fff7ed',
      route: '/ai-assistant/answer-evaluator',
    },
    {
      title: 'Lecture Summarizer',
      desc: 'Convert audio transcripts into organized lecture takeaways.',
      icon: 'microphone-alt',
      color: '#3b82f6',
      bg: '#eff6ff',
      route: '/ai-assistant/lecture-summarizer',
    },
  ];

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
          eyebrow="Powered by Google Gemini"
          title="AI Learning Hub"
          description="Complete suite of intelligent tools designed for academic excellence."
          showBack
        />

        {/* Voice Assistant Shortcut Banner */}
        <Pressable
          onPress={() => router.push('/ai-assistant/voice')}
          style={styles.voiceBanner}
        >
          <View style={styles.voiceLeft}>
            <View style={styles.voiceCircle}>
              <FontAwesome5 name="microphone" size={18} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.voiceTitle}>Voice Study Assistant</Text>
              <Text style={styles.voiceSub}>Ask questions verbally with live speech feedback</Text>
            </View>
          </View>
          <FontAwesome5 name="arrow-right" size={14} color="#fff" />
        </Pressable>

        {/* Tool Cards Grid */}
        <View style={styles.grid}>
          {AI_TOOLS.map((tool) => (
            <Card
              key={tool.title}
              elevation="sm"
              onPress={() => router.push(tool.route)}
              style={styles.toolCard}
            >
              <View style={styles.cardHeader}>
                <View style={[styles.iconBox, { backgroundColor: tool.bg }]}>
                  <FontAwesome5 name={tool.icon} size={20} color={tool.color} />
                </View>
                <FontAwesome5 name="arrow-right" size={11} color={colors.muted} />
              </View>

              <Text style={styles.toolTitle}>{tool.title}</Text>
              <Text style={styles.toolDesc}>{tool.desc}</Text>
            </Card>
          ))}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { paddingVertical: spacing.md },
  voiceBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primary,
    padding: spacing.md,
    borderRadius: radius.xl,
    marginBottom: spacing.md,
  },
  voiceLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  voiceCircle: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  voiceTitle: { fontSize: 15, fontWeight: '800', color: '#fff' },
  voiceSub: { fontSize: 11, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  grid: { gap: 10 },
  toolCard: { padding: spacing.md },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolTitle: { fontSize: 15, fontWeight: '800', color: colors.text, marginBottom: 4 },
  toolDesc: { fontSize: 12, color: colors.muted, lineHeight: 17 },
});
