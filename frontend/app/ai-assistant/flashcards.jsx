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
import quizService from '../../services/quizService';
import { useAuth } from '../../context/AuthContext';

export default function FlashcardsScreen() {
  const { user } = useAuth();
  const { horizontalPadding, centeredContainer } = useResponsive();

  const [topic, setTopic] = useState('Operating Systems');
  const [deck, setDeck] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    if (!topic.trim()) return;
    setLoading(true);
    setIsFlipped(false);
    setCurrentIndex(0);

    try {
      const cards = await aiService.generateFlashcards({ topic: topic.trim(), count: 5 });
      setDeck(cards);

      // Save deck
      await quizService.saveFlashcardDeck({
        deckTitle: `${topic} Deck`,
        subject: 'General',
        cards,
        userId: user?.id || user?._id || 'workspace',
      });
    } finally {
      setLoading(false);
    }
  };

  const shuffleDeck = () => {
    const shuffled = [...deck].sort(() => Math.random() - 0.5);
    setDeck(shuffled);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const currentCard = deck[currentIndex];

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
          eyebrow="Spaced Retrieval"
          title="AI Flashcards"
          description="Interactive 3D flip-cards with confidence ratings and shuffle."
          showBack
        />

        {/* Topic Input */}
        <Card elevation="sm" style={styles.formCard}>
          <Text style={styles.label}>FLASHCARD TOPIC *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Computer Networks Protocol Stack"
            placeholderTextColor={colors.muted}
            value={topic}
            onChangeText={setTopic}
          />
          <CustomButton
            title="Generate Flashcard Deck"
            onPress={handleGenerate}
            loading={loading}
          />
        </Card>

        {/* Flip Card Interaction */}
        {deck.length > 0 && currentCard ? (
          <View style={styles.deckContainer}>
            <View style={styles.deckTopRow}>
              <Text style={styles.cardCounter}>
                Card {currentIndex + 1} of {deck.length}
              </Text>
              <Pressable onPress={shuffleDeck} style={styles.shuffleBtn}>
                <FontAwesome5 name="random" size={12} color={colors.primary} />
                <Text style={styles.shuffleText}>Shuffle</Text>
              </Pressable>
            </View>

            {/* The Flashcard itself */}
            <Pressable
              onPress={() => setIsFlipped(!isFlipped)}
              style={[styles.flipCard, isFlipped ? styles.flipCardBack : styles.flipCardFront]}
            >
              <Text style={styles.sideLabel}>
                {isFlipped ? 'ANSWER (BACK)' : 'QUESTION (FRONT)'}
              </Text>

              <Text style={styles.cardContentText}>
                {isFlipped ? currentCard.answer : currentCard.question}
              </Text>

              <Text style={styles.tapToFlip}>
                {isFlipped ? 'Tap to see Question' : 'Tap to reveal Answer'}
              </Text>
            </Pressable>

            {/* Difficulty Rating Buttons */}
            {isFlipped ? (
              <View style={styles.ratingRow}>
                <Pressable
                  onPress={() => {
                    setIsFlipped(false);
                    setCurrentIndex((prev) => (prev + 1) % deck.length);
                  }}
                  style={[styles.rateBtn, { backgroundColor: colors.dangerLight }]}
                >
                  <Text style={[styles.rateText, { color: colors.danger }]}>Hard (1d)</Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    setIsFlipped(false);
                    setCurrentIndex((prev) => (prev + 1) % deck.length);
                  }}
                  style={[styles.rateBtn, { backgroundColor: colors.warningLight }]}
                >
                  <Text style={[styles.rateText, { color: colors.warning }]}>Good (3d)</Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    setIsFlipped(false);
                    setCurrentIndex((prev) => (prev + 1) % deck.length);
                  }}
                  style={[styles.rateBtn, { backgroundColor: colors.successLight }]}
                >
                  <Text style={[styles.rateText, { color: colors.success }]}>Easy (7d)</Text>
                </Pressable>
              </View>
            ) : null}

            {/* Next / Prev Nav */}
            <View style={styles.navRow}>
              <Pressable
                onPress={() => {
                  setIsFlipped(false);
                  setCurrentIndex((prev) => Math.max(0, prev - 1));
                }}
                disabled={currentIndex === 0}
                style={[styles.navBtn, currentIndex === 0 && { opacity: 0.4 }]}
              >
                <FontAwesome5 name="arrow-left" size={14} color={colors.primary} />
                <Text style={styles.navText}>Previous</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setIsFlipped(false);
                  setCurrentIndex((prev) => Math.min(deck.length - 1, prev + 1));
                }}
                disabled={currentIndex === deck.length - 1}
                style={[styles.navBtn, currentIndex === deck.length - 1 && { opacity: 0.4 }]}
              >
                <Text style={styles.navText}>Next</Text>
                <FontAwesome5 name="arrow-right" size={14} color={colors.primary} />
              </Pressable>
            </View>
          </View>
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
  deckContainer: { gap: 12 },
  deckTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardCounter: { fontSize: 12, fontWeight: '800', color: colors.muted },
  shuffleBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  shuffleText: { fontSize: 12, color: colors.primary, fontWeight: '700' },
  flipCard: {
    minHeight: 220,
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
  },
  flipCardFront: { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border },
  flipCardBack: { backgroundColor: colors.primaryLight, borderWidth: 1.5, borderColor: colors.primary },
  sideLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 1.2, color: colors.muted },
  cardContentText: { fontSize: 16, fontWeight: '700', color: colors.text, textAlign: 'center', lineHeight: 24, marginVertical: 14 },
  tapToFlip: { fontSize: 11, color: colors.primary, fontWeight: '700' },
  ratingRow: { flexDirection: 'row', gap: 8 },
  rateBtn: { flex: 1, paddingVertical: 10, borderRadius: radius.md, alignItems: 'center' },
  rateText: { fontSize: 11, fontWeight: '800' },
  navRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4 },
  navBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8 },
  navText: { fontSize: 13, fontWeight: '700', color: colors.primary },
});
