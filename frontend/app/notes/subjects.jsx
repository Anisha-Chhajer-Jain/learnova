import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { FontAwesome5 } from '@expo/vector-icons';
import colors, { radius, spacing } from '../../constants/theme';
import useResponsive from '../../hooks/useResponsive';
import ScreenHeader from '../../components/ScreenHeader';
import Card from '../../components/common/Card';
import BottomSheetModal from '../../components/common/BottomSheetModal';
import CustomButton from '../../src/components/CustomButton';
import subjectService from '../../services/subjectService';
import { useAuth } from '../../context/AuthContext';

const ICONS = ['book', 'laptop-code', 'square-root-alt', 'atom', 'brain', 'dna', 'flask', 'globe'];
const PALETTE = ['#6d5ce8', '#4285f4', '#168a68', '#f59e0b', '#ec4899', '#8b5cf6'];

export default function SubjectsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { horizontalPadding, centeredContainer, scale } = useResponsive();

  const [subjects, setSubjects] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('book');
  const [selectedColor, setSelectedColor] = useState('#6d5ce8');
  const [saving, setSaving] = useState(false);

  const loadSubjects = async () => {
    const list = await subjectService.getSubjects(user?.id || user?._id);
    setSubjects(list);
  };

  useEffect(() => {
    loadSubjects();
  }, []);

  const handleCreate = async () => {
    if (!name.trim()) {
      Alert.alert('Required', 'Please enter a subject name');
      return;
    }
    setSaving(true);
    try {
      await subjectService.createSubject({
        name: name.trim(),
        description: desc.trim(),
        icon: selectedIcon,
        color: selectedColor,
        userId: user?.id || user?._id || 'workspace',
      });
      setName('');
      setDesc('');
      setModalVisible(false);
      loadSubjects();
    } catch {
      Alert.alert('Error', 'Could not create subject');
    }
    setSaving(false);
  };

  const handleDelete = (id, subName) => {
    Alert.alert('Delete Subject', `Delete "${subName}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await subjectService.deleteSubject(id);
          loadSubjects();
        },
      },
    ]);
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
          eyebrow="Notes Organization"
          title="Subject Management"
          description="Organize your study notes, flashcards, and quizzes by academic subject."
          showBack
          action={
            <Pressable
              onPress={() => setModalVisible(true)}
              style={styles.addBtn}
            >
              <FontAwesome5 name="plus" size={12} color="#fff" />
              <Text style={styles.addBtnText}>Add Subject</Text>
            </Pressable>
          }
        />

        <View style={styles.list}>
          {subjects.map((sub) => (
            <Card
              key={sub._id || sub.id}
              elevation="sm"
              style={styles.subjectCard}
              onPress={() => {
                router.push({
                  pathname: '/notes',
                  params: { subject: sub.name },
                });
              }}
            >
              <View style={styles.cardRow}>
                <View style={[styles.iconBox, { backgroundColor: `${sub.color || colors.primary}18` }]}>
                  <FontAwesome5
                    name={sub.icon || 'book'}
                    size={22}
                    color={sub.color || colors.primary}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.subTitle}>{sub.name}</Text>
                  {sub.description ? (
                    <Text style={styles.subDesc} numberOfLines={1}>
                      {sub.description}
                    </Text>
                  ) : null}
                  <Text style={styles.notesCount}>
                    {sub.notesCount || 0} notes saved
                  </Text>
                </View>

                <Pressable
                  onPress={(e) => {
                    e.stopPropagation?.();
                    handleDelete(sub._id || sub.id, sub.name);
                  }}
                  hitSlop={8}
                  style={styles.delBtn}
                >
                  <FontAwesome5 name="trash-alt" size={12} color={colors.muted} />
                </Pressable>
              </View>
            </Card>
          ))}
        </View>

        {/* Create Subject Modal */}
        <BottomSheetModal
          visible={modalVisible}
          onClose={() => setModalVisible(false)}
          title="New Academic Subject"
          subtitle="Group notes and quizzes into a structured subject"
        >
          <View style={styles.modalForm}>
            <Text style={styles.label}>SUBJECT NAME *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Distributed Systems"
              placeholderTextColor={colors.muted}
              value={name}
              onChangeText={setName}
            />

            <Text style={styles.label}>DESCRIPTION</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Consensus, Paxos and MapReduce"
              placeholderTextColor={colors.muted}
              value={desc}
              onChangeText={setDesc}
            />

            <Text style={styles.label}>CHOOSE ICON</Text>
            <View style={styles.iconGrid}>
              {ICONS.map((ic) => (
                <Pressable
                  key={ic}
                  onPress={() => setSelectedIcon(ic)}
                  style={[
                    styles.iconChoice,
                    selectedIcon === ic && styles.iconChoiceActive,
                  ]}
                >
                  <FontAwesome5
                    name={ic}
                    size={16}
                    color={selectedIcon === ic ? colors.primary : colors.muted}
                  />
                </Pressable>
              ))}
            </View>

            <Text style={styles.label}>CHOOSE COLOR</Text>
            <View style={styles.colorRow}>
              {PALETTE.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setSelectedColor(c)}
                  style={[
                    styles.colorDot,
                    { backgroundColor: c },
                    selectedColor === c && styles.colorDotActive,
                  ]}
                />
              ))}
            </View>

            <CustomButton
              title="Create Subject"
              onPress={handleCreate}
              loading={saving}
              style={{ marginTop: 14 }}
            />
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
  list: { gap: 10 },
  subjectCard: { padding: spacing.md },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  subDesc: { fontSize: 12, color: colors.muted, marginTop: 2 },
  notesCount: { fontSize: 11, color: colors.primary, fontWeight: '700', marginTop: 4 },
  delBtn: { padding: 8 },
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
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  iconChoice: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconChoiceActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  colorRow: { flexDirection: 'row', gap: 12 },
  colorDot: { width: 28, height: 28, borderRadius: 14 },
  colorDotActive: { borderWidth: 3, borderColor: '#fff', shadowColor: '#000', elevation: 2 },
});
