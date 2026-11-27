import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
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

const INITIAL_VOICE_NOTES = [
  { id: 'vn_1', title: 'Midterm Review Voice Memo', duration: '01:45', date: 'Nov 26, 2026', subject: 'Computer Science' },
  { id: 'vn_2', title: 'Calculus Vector Calculus Summary', duration: '03:12', date: 'Nov 25, 2026', subject: 'Mathematics' },
];

export default function VoiceNotesScreen() {
  const { horizontalPadding, centeredContainer } = useResponsive();

  const [recordings, setRecordings] = useState(INITIAL_VOICE_NOTES);
  const [isRecording, setIsRecording] = useState(false);
  const [playingId, setPlayingId] = useState(null);

  const toggleRecord = () => {
    if (isRecording) {
      setIsRecording(false);
      const newRec = {
        id: `vn_${Date.now()}`,
        title: `Voice Memo #${recordings.length + 1}`,
        duration: '00:54',
        date: 'Just now',
        subject: 'General Study',
      };
      setRecordings([newRec, ...recordings]);
      Alert.alert('Recording Saved', 'Voice note captured successfully.');
    } else {
      setIsRecording(true);
    }
  };

  const togglePlay = (id) => {
    if (playingId === id) {
      setPlayingId(null);
    } else {
      setPlayingId(id);
    }
  };

  const handleDelete = (id) => {
    setRecordings(recordings.filter((r) => r.id !== id));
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
          eyebrow="Audio Memos"
          title="Voice Notes"
          description="Record quick thoughts, professor remarks, and spoken study reflections."
          showBack
        />

        {/* Recorder Card */}
        <Card elevation="sm" style={styles.recorderCard}>
          <Pressable
            onPress={toggleRecord}
            style={[styles.recordBtn, isRecording && styles.recordBtnActive]}
          >
            <FontAwesome5
              name={isRecording ? 'stop' : 'microphone'}
              size={28}
              color="#fff"
            />
          </Pressable>

          <Text style={styles.recordStatus}>
            {isRecording ? 'Recording audio memo... Tap to stop' : 'Tap to start voice recording'}
          </Text>
        </Card>

        {/* Saved List */}
        <View style={styles.list}>
          <Text style={styles.listHeading}>SAVED VOICE NOTES ({recordings.length})</Text>

          {recordings.map((rec) => {
            const isPlaying = playingId === rec.id;
            return (
              <Card key={rec.id} elevation="sm" style={styles.card}>
                <View style={styles.row}>
                  <Pressable
                    onPress={() => togglePlay(rec.id)}
                    style={[styles.playBtn, isPlaying && styles.playBtnActive]}
                  >
                    <FontAwesome5
                      name={isPlaying ? 'pause' : 'play'}
                      size={14}
                      color={isPlaying ? '#fff' : colors.primary}
                    />
                  </Pressable>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.title}>{rec.title}</Text>
                    <Text style={styles.meta}>
                      {rec.duration} • {rec.subject} • {rec.date}
                    </Text>
                  </View>

                  <Pressable onPress={() => handleDelete(rec.id)} hitSlop={8} style={styles.delBtn}>
                    <FontAwesome5 name="trash-alt" size={12} color={colors.muted} />
                  </Pressable>
                </View>
              </Card>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { paddingVertical: spacing.md },
  recorderCard: { padding: spacing.xl, alignItems: 'center', marginBottom: spacing.md },
  recordBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  recordBtnActive: { backgroundColor: colors.danger, shadowColor: colors.danger },
  recordStatus: { fontSize: 13, fontWeight: '700', color: colors.text, marginTop: 14 },
  list: { gap: 10 },
  listHeading: { fontSize: 11, fontWeight: '800', color: colors.muted, letterSpacing: 1.2, marginBottom: 4 },
  card: { padding: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  playBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtnActive: { backgroundColor: colors.primary },
  title: { fontSize: 14, fontWeight: '800', color: colors.text },
  meta: { fontSize: 11, color: colors.muted, marginTop: 2 },
  delBtn: { padding: 6 },
});
