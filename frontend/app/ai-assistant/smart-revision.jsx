import React, { useState, useEffect } from 'react';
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
import Badge from '../../components/common/Badge';
import BottomSheetModal from '../../components/common/BottomSheetModal';
import CustomButton from '../../src/components/CustomButton';
import quizService from '../../services/quizService';
import { useAuth } from '../../context/AuthContext';

export default function SmartRevisionScreen() {
  const { user } = useAuth();
  const { horizontalPadding, centeredContainer } = useResponsive();

  const [revisions, setRevisions] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [topic, setTopic] = useState('');
  const [subject, setSubject] = useState('Computer Science');

  const loadRevisions = async () => {
    const list = await quizService.getRevisions(user?.id || user?._id);
    if (!list.length) {
      // Seed initial items if empty
      const item1 = await quizService.scheduleRevision({
        topic: 'Graph Theory & BFS/DFS',
        subject: 'Computer Science',
        intervalDays: 1,
        userId: user?.id || user?._id,
      });
      const item2 = await quizService.scheduleRevision({
        topic: 'Eigenvalues & Matrix Diagonalization',
        subject: 'Mathematics',
        intervalDays: 3,
        userId: user?.id || user?._id,
      });
      setRevisions([item1, item2]);
      return;
    }
    setRevisions(list);
  };

  useEffect(() => {
    loadRevisions();
  }, []);

  const handleAdd = async () => {
    if (!topic.trim()) return;
    await quizService.scheduleRevision({
      topic: topic.trim(),
      subject,
      intervalDays: 1,
      userId: user?.id || user?._id,
    });
    setTopic('');
    setModalVisible(false);
    loadRevisions();
  };

  const handleReview = async (id, performance) => {
    await quizService.reviewRevision(id, performance);
    loadRevisions();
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
          eyebrow="Spaced Repetition"
          title="Smart Revision"
          description="Algorithmic review schedules ensuring maximum retention right before memory decay."
          showBack
          action={
            <Pressable onPress={() => setModalVisible(true)} style={styles.addBtn}>
              <FontAwesome5 name="plus" size={11} color="#fff" />
              <Text style={styles.addBtnText}>Schedule Topic</Text>
            </Pressable>
          }
        />

        <View style={styles.list}>
          {revisions.map((rev) => {
            const nextDate = new Date(rev.nextRevisionDate).toLocaleDateString([], {
              month: 'short',
              day: 'numeric',
            });
            const isDueToday = new Date(rev.nextRevisionDate) <= new Date();

            return (
              <Card key={rev._id || rev.id} elevation="sm" style={styles.card}>
                <View style={styles.headerRow}>
                  <Badge
                    label={isDueToday ? 'DUE TODAY' : `NEXT: ${nextDate}`}
                    variant={isDueToday ? 'warning' : 'primary'}
                    size="sm"
                  />
                  <Text style={styles.intervalText}>
                    Interval: {rev.intervalDays}d ({rev.repetitionCount || 1}x reviewed)
                  </Text>
                </View>

                <Text style={styles.topicTitle}>{rev.topic}</Text>
                <Text style={styles.subjectText}>{rev.subject}</Text>

                <View style={styles.actionRow}>
                  <Text style={styles.reviewPrompt}>How well do you remember this?</Text>
                  <View style={styles.btnRow}>
                    <Pressable
                      onPress={() => handleReview(rev._id || rev.id, 'needs_practice')}
                      style={[styles.rateBtn, { backgroundColor: colors.dangerLight }]}
                    >
                      <Text style={[styles.rateBtnText, { color: colors.danger }]}>Needs Practice</Text>
                    </Pressable>

                    <Pressable
                      onPress={() => handleReview(rev._id || rev.id, 'understood')}
                      style={[styles.rateBtn, { backgroundColor: colors.successLight }]}
                    >
                      <Text style={[styles.rateBtnText, { color: colors.success }]}>Understood</Text>
                    </Pressable>
                  </View>
                </View>
              </Card>
            );
          })}
        </View>

        {/* Modal */}
        <BottomSheetModal
          visible={modalVisible}
          onClose={() => setModalVisible(false)}
          title="Schedule Spaced Revision"
          subtitle="Add a topic to your scientific spaced repetition tracker"
        >
          <View style={styles.modalForm}>
            <Text style={styles.label}>TOPIC NAME *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Memory Management & Paging"
              placeholderTextColor={colors.muted}
              value={topic}
              onChangeText={setTopic}
            />

            <Text style={styles.label}>SUBJECT</Text>
            <TextInput
              style={styles.input}
              placeholder="Computer Science"
              placeholderTextColor={colors.muted}
              value={subject}
              onChangeText={setSubject}
            />

            <CustomButton title="Schedule for Review" onPress={handleAdd} style={{ marginTop: 12 }} />
          </View>
        </BottomSheetModal>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { paddingVertical: spacing.md },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  addBtnText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  list: { gap: 12 },
  card: { padding: spacing.md },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  intervalText: { fontSize: 11, color: colors.muted, fontWeight: '600' },
  topicTitle: { fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 2 },
  subjectText: { fontSize: 12, color: colors.primary, fontWeight: '600', marginBottom: 12 },
  actionRow: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  reviewPrompt: { fontSize: 11, fontWeight: '700', color: colors.muted, marginBottom: 8 },
  btnRow: { flexDirection: 'row', gap: 10 },
  rateBtn: { flex: 1, paddingVertical: 8, borderRadius: radius.md, alignItems: 'center' },
  rateBtnText: { fontSize: 11, fontWeight: '800' },
  modalForm: { gap: 10 },
  label: { fontSize: 11, fontWeight: '800', color: colors.muted, letterSpacing: 1.2 },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    height: 44,
    color: colors.text,
    fontSize: 14,
  },
});
