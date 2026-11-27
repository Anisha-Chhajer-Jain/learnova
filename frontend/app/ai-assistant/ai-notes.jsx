import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  Alert,
  Pressable,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { FontAwesome5 } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import colors, { radius, spacing } from '../../constants/theme';
import useResponsive from '../../hooks/useResponsive';
import ScreenHeader from '../../components/ScreenHeader';
import Card from '../../components/common/Card';
import CustomButton from '../../src/components/CustomButton';
import aiService from '../../services/aiService';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function AiNotesGeneratorScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { horizontalPadding, centeredContainer } = useResponsive();

  const [topic, setTopic] = useState('');
  const [subject, setSubject] = useState('Computer Science');
  const [generatedNotes, setGeneratedNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [savingNote, setSavingNote] = useState(false);

  const handleGenerate = async () => {
    if (!topic.trim()) {
      Alert.alert('Required', 'Please enter a topic to generate notes for.');
      return;
    }
    setLoading(true);
    setGeneratedNotes('');
    try {
      const res = await aiService.generateNotes({ topic: topic.trim(), subject });
      setGeneratedNotes(res);
    } catch {
      Alert.alert('Error', 'Failed to generate notes. Check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToMyNotes = async () => {
    if (!generatedNotes.trim()) return;
    setSavingNote(true);
    try {
      await api.post('/notes', {
        title: topic.trim(),
        subject,
        content: generatedNotes,
        userId: user?.id || user?._id || 'workspace',
      });
      Alert.alert('Saved', 'Note saved to your Notebook.', [
        { text: 'View Notes', onPress: () => router.push('/notes') },
        { text: 'OK' },
      ]);
    } catch {
      Alert.alert('Error', 'Could not save note.');
    } finally {
      setSavingNote(false);
    }
  };

  const handleCopy = async () => {
    if (!generatedNotes.trim()) return;
    await Clipboard.setStringAsync(generatedNotes);
    Alert.alert('Copied', 'Notes copied to clipboard.');
  };

  const handleShare = async () => {
    if (!generatedNotes.trim()) return;
    try {
      await Share.share({
        title: `${topic} - Study Notes`,
        message: `${topic.toUpperCase()} NOTES\n\n${generatedNotes}`,
      });
    } catch (err) {
      Alert.alert('Share failed', err.message);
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
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader
          eyebrow="AI LEARNING"
          title="Notes Generator"
          description="Generate structured study notes with definitions, formulas and key summaries."
          showBack
        />

        {/* Input Card */}
        <Card elevation="sm" style={styles.formCard}>
          <Text style={styles.label}>TOPIC *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Binary Trees and Traversal"
            placeholderTextColor={colors.muted}
            value={topic}
            onChangeText={setTopic}
            returnKeyType="next"
          />

          <Text style={styles.label}>SUBJECT</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Data Structures"
            placeholderTextColor={colors.muted}
            value={subject}
            onChangeText={setSubject}
            returnKeyType="done"
          />

          <CustomButton
            title="Generate Notes"
            onPress={handleGenerate}
            loading={loading}
            style={styles.generateBtn}
          />
        </Card>

        {/* Result Card */}
        {generatedNotes ? (
          <Card elevation="md" style={styles.notesCard}>
            {/* Header row */}
            <View style={styles.notesHeader}>
              <View style={styles.notesTitleRow}>
                <FontAwesome5 name="book-open" size={14} color={colors.primary} />
                <Text style={styles.notesTitle} numberOfLines={1}>
                  {topic.toUpperCase()}
                </Text>
              </View>
              <Text style={styles.subjectBadge}>{subject}</Text>
            </View>

            {/* Editable notes body */}
            <TextInput
              style={styles.notesBody}
              value={generatedNotes}
              onChangeText={setGeneratedNotes}
              multiline
              textAlignVertical="top"
              placeholder="Your notes will appear here..."
              placeholderTextColor={colors.muted}
            />

            {/* Action row */}
            <View style={styles.actionRow}>
              <Pressable
                onPress={handleSaveToMyNotes}
                disabled={savingNote}
                style={({ pressed }) => [styles.actionBtn, styles.saveBtn, pressed && { opacity: 0.75 }]}
              >
                <FontAwesome5 name="save" size={12} color="#fff" />
                <Text style={styles.actionBtnText}>
                  {savingNote ? 'Saving...' : 'Save'}
                </Text>
              </Pressable>

              <Pressable
                onPress={handleCopy}
                style={({ pressed }) => [styles.actionBtn, styles.copyBtn, pressed && { opacity: 0.75 }]}
              >
                <FontAwesome5 name="copy" size={12} color={colors.primary} />
                <Text style={[styles.actionBtnText, { color: colors.primary }]}>Copy</Text>
              </Pressable>

              <Pressable
                onPress={handleShare}
                style={({ pressed }) => [styles.actionBtn, styles.shareBtn, pressed && { opacity: 0.75 }]}
              >
                <FontAwesome5 name="share-alt" size={12} color={colors.secondary || '#10b981'} />
                <Text style={[styles.actionBtnText, { color: colors.secondary || '#10b981' }]}>Share</Text>
              </Pressable>
            </View>
          </Card>
        ) : null}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { paddingVertical: spacing.md },

  formCard: { marginBottom: spacing.md },
  label: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.muted,
    letterSpacing: 1.3,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: colors.background || '#f5f6fa',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    height: 46,
    color: colors.text,
    fontSize: 14,
    marginBottom: 12,
  },
  generateBtn: { marginTop: 4 },

  notesCard: { marginBottom: spacing.lg },
  notesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  notesTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: 8,
  },
  notesTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: colors.primary,
    flex: 1,
  },
  subjectBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.muted,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  notesBody: {
    fontSize: 14,
    lineHeight: 23,
    color: colors.text,
    minHeight: 180,
    marginBottom: 16,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.full,
    flex: 1,
    justifyContent: 'center',
  },
  saveBtn: { backgroundColor: colors.success || '#10b981' },
  copyBtn: { backgroundColor: colors.primaryLight || '#ede9fe', borderWidth: 1, borderColor: colors.primary },
  shareBtn: { backgroundColor: '#ecfdf5', borderWidth: 1, borderColor: colors.secondary || '#10b981' },
  actionBtnText: { fontSize: 12, fontWeight: '700', color: '#fff' },
});
