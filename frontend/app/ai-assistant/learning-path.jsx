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

export default function LearningPathScreen() {
  const { horizontalPadding, centeredContainer } = useResponsive();

  const [skill, setSkill] = useState('Machine Learning Engineer');
  const [roadmap, setRoadmap] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    if (!skill.trim()) return;
    setLoading(true);
    try {
      const res = await aiService.generateLearningPath({ skill: skill.trim() });
      setRoadmap(res);
    } finally {
      setLoading(false);
    }
  };

  const toggleTopic = (mIdx, tIdx) => {
    setRoadmap((prev) => {
      const copy = JSON.parse(JSON.stringify(prev));
      copy[mIdx].topics[tIdx].completed = !copy[mIdx].topics[tIdx].completed;
      return copy;
    });
  };

  // Calculate overall progress
  let totalTopics = 0;
  let doneTopics = 0;
  roadmap.forEach((m) => {
    m.topics.forEach((t) => {
      totalTopics += 1;
      if (t.completed) doneTopics += 1;
    });
  });
  const percent = totalTopics > 0 ? Math.round((doneTopics / totalTopics) * 100) : 0;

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
          eyebrow="Curriculum Roadmap"
          title="AI Learning Path"
          description="Structured milestones, progressive modules & checklist for any skill."
          showBack
        />

        <Card elevation="sm" style={styles.formCard}>
          <Text style={styles.label}>WHAT DO YOU WANT TO MASTER? *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Full-Stack Web Development, Data Science"
            placeholderTextColor={colors.muted}
            value={skill}
            onChangeText={setSkill}
          />
          <CustomButton title="Generate Learning Path" onPress={handleGenerate} loading={loading} />
        </Card>

        {roadmap.length > 0 ? (
          <View style={styles.roadmapWrap}>
            {/* Progress Card */}
            <Card elevation="sm" style={styles.progressCard}>
              <View style={styles.progHeader}>
                <Text style={styles.progTitle}>Curriculum Mastery</Text>
                <Text style={styles.progPercent}>{percent}% Completed</Text>
              </View>
              <View style={styles.bar}>
                <View style={[styles.barFill, { width: `${percent}%` }]} />
              </View>
              <Text style={styles.progSub}>
                {doneTopics} of {totalTopics} topics mastered
              </Text>
            </Card>

            {/* Modules */}
            {roadmap.map((module, mIdx) => (
              <Card key={mIdx} elevation="sm" style={styles.moduleCard}>
                <View style={styles.moduleHeader}>
                  <View style={styles.badgeNum}>
                    <Text style={styles.badgeNumText}>{mIdx + 1}</Text>
                  </View>
                  <Text style={styles.moduleTitle}>{module.title}</Text>
                </View>

                <View style={styles.topicsList}>
                  {module.topics.map((top, tIdx) => (
                    <Pressable
                      key={tIdx}
                      onPress={() => toggleTopic(mIdx, tIdx)}
                      style={styles.topicRow}
                    >
                      <FontAwesome5
                        name={top.completed ? 'check-square' : 'square'}
                        size={16}
                        color={top.completed ? colors.success : colors.muted}
                      />
                      <Text
                        style={[
                          styles.topicName,
                          top.completed && styles.topicNameDone,
                        ]}
                      >
                        {top.name}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </Card>
            ))}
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
  roadmapWrap: { gap: 12 },
  progressCard: { padding: spacing.md },
  progHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  progTitle: { fontSize: 14, fontWeight: '800', color: colors.text },
  progPercent: { fontSize: 13, fontWeight: '800', color: colors.primary },
  bar: { height: 7, backgroundColor: colors.background, borderRadius: radius.full, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: colors.primary, borderRadius: radius.full },
  progSub: { fontSize: 11, color: colors.muted, marginTop: 6 },
  moduleCard: { padding: spacing.md },
  moduleHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  badgeNum: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeNumText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  moduleTitle: { fontSize: 14, fontWeight: '800', color: colors.text, flex: 1 },
  topicsList: { gap: 8 },
  topicRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  topicName: { fontSize: 13, color: colors.text, flex: 1 },
  topicNameDone: { textDecorationLine: 'line-through', color: colors.muted },
});
