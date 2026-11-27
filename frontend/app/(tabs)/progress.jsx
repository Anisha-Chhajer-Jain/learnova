import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  RefreshControl,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import colors, { radius, spacing } from '../../constants/theme';
import useResponsive from '../../hooks/useResponsive';
import ScreenHeader from '../../components/ScreenHeader';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import analyticsService from '../../services/analyticsService';
import { useAuth } from '../../context/AuthContext';

export default function ProgressDashboardScreen() {
  const { user } = useAuth();
  const { horizontalPadding, centeredContainer, scale } = useResponsive();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    try {
      const data = await analyticsService.getDashboardAnalytics(user?.id || user?._id);
      setStats(data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  if (!stats) return null;

  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const maxWeeklyHour = Math.max(1, ...Object.values(stats.weeklyStudyHours || {}));

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingHorizontal: horizontalPadding },
          centeredContainer,
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        <ScreenHeader
          eyebrow="Real-Time Analytics"
          title="Study Progress"
          description="Calculated from your verified focus timers, completed tasks & quiz attempts."
          showBack
        />

        {/* Top KPI Metrics Row */}
        <View style={styles.kpiRow}>
          <Card elevation="sm" style={styles.kpiCard}>
            <View style={styles.kpiIconBox}>
              <FontAwesome5 name="clock" size={16} color={colors.primary} />
            </View>
            <Text style={styles.kpiNum}>{stats.totalHours}h</Text>
            <Text style={styles.kpiLabel}>Total Study</Text>
          </Card>

          <Card elevation="sm" style={styles.kpiCard}>
            <View style={[styles.kpiIconBox, { backgroundColor: '#fff7ed' }]}>
              <FontAwesome5 name="fire" size={16} color="#f97316" />
            </View>
            <Text style={[styles.kpiNum, { color: '#f97316' }]}>{stats.currentStreak}d</Text>
            <Text style={styles.kpiLabel}>Current Streak</Text>
          </Card>

          <Card elevation="sm" style={styles.kpiCard}>
            <View style={[styles.kpiIconBox, { backgroundColor: colors.successLight }]}>
              <FontAwesome5 name="check-double" size={16} color={colors.success} />
            </View>
            <Text style={[styles.kpiNum, { color: colors.success }]}>{stats.completedTasks}</Text>
            <Text style={styles.kpiLabel}>Tasks Done</Text>
          </Card>
        </View>

        {/* Weekly Study Time Graph */}
        <Card elevation="sm" style={styles.graphCard}>
          <View style={styles.graphHeader}>
            <View>
              <Text style={styles.graphHeading}>WEEKLY STUDY TIME</Text>
              <Text style={styles.graphSub}>Daily focus hours across this week</Text>
            </View>
            <Badge label={`Today: ${stats.todayHours}h`} variant="primary" size="sm" />
          </View>

          {/* Bar Chart */}
          <View style={styles.barChart}>
            {weekDays.map((day) => {
              const h = stats.weeklyStudyHours?.[day] || 0;
              const fillPct = Math.round((h / maxWeeklyHour) * 100);

              return (
                <View key={day} style={styles.barCol}>
                  <Text style={styles.barValText}>{h > 0 ? `${h}h` : ''}</Text>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { height: `${Math.max(8, fillPct)}%` }]} />
                  </View>
                  <Text style={styles.barDayText}>{day}</Text>
                </View>
              );
            })}
          </View>
        </Card>

        {/* Subject-wise Progress */}
        <Card elevation="sm" style={styles.subjectCard}>
          <Text style={styles.sectionHeading}>SUBJECT-WISE STUDY HOURS</Text>

          {stats.subjectBreakdown?.map((sb, idx) => (
            <View key={idx} style={styles.subjectRow}>
              <View style={styles.subMeta}>
                <Text style={styles.subName}>{sb.subject}</Text>
                <Text style={styles.subHours}>{sb.hours} hrs ({sb.percentage}%)</Text>
              </View>
              <View style={styles.subTrack}>
                <View style={[styles.subFill, { width: `${sb.percentage}%` }]} />
              </View>
            </View>
          ))}
        </Card>

        {/* Quiz Performance Card */}
        <Card elevation="sm" style={styles.quizCard}>
          <View style={styles.quizHeader}>
            <FontAwesome5 name="chart-pie" size={16} color={colors.warning} />
            <Text style={styles.sectionHeading}>QUIZ PERFORMANCE</Text>
          </View>

          <View style={styles.quizStatsRow}>
            <View style={styles.qStat}>
              <Text style={styles.qStatVal}>{stats.quiz?.averageAccuracy}%</Text>
              <Text style={styles.qStatLbl}>Avg Accuracy</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.qStat}>
              <Text style={styles.qStatVal}>{stats.quiz?.bestScore}%</Text>
              <Text style={styles.qStatLbl}>Best Score</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.qStat}>
              <Text style={styles.qStatVal}>{stats.quiz?.attemptsCount}</Text>
              <Text style={styles.qStatLbl}>Quizzes Taken</Text>
            </View>
          </View>
        </Card>

        {/* Streak Calendar Highlight */}
        <Card elevation="sm" style={styles.streakCard}>
          <View style={styles.streakHeader}>
            <View style={styles.streakTitleWrap}>
              <FontAwesome5 name="fire" size={18} color="#f97316" />
              <Text style={styles.streakCardTitle}>Study Streak Calendar</Text>
            </View>
            <Text style={styles.longestBadge}>Record: {stats.longestStreak} days</Text>
          </View>

          <Text style={styles.streakDesc}>
            {stats.activeStudyDates?.length} total days with recorded focus sessions or study blocks in database.
          </Text>

          <View style={styles.datesGrid}>
            {stats.activeStudyDates?.slice(-14).map((d, idx) => (
              <View key={idx} style={styles.datePill}>
                <FontAwesome5 name="check" size={10} color={colors.success} />
                <Text style={styles.datePillText}>{d.slice(5)}</Text>
              </View>
            ))}
          </View>
        </Card>

        {/* Unlocked Achievements */}
        <Card elevation="sm" style={styles.achCard}>
          <View style={styles.achHeader}>
            <FontAwesome5 name="trophy" size={18} color={colors.gold} />
            <Text style={styles.sectionHeading}>UNLOCKED ACHIEVEMENTS ({stats.achievements?.length || 0})</Text>
          </View>

          <View style={styles.achList}>
            {stats.achievements?.map((ach, idx) => (
              <View key={idx} style={styles.achItem}>
                <View style={styles.achIcon}>
                  <FontAwesome5 name={ach.icon || 'award'} size={18} color={colors.gold} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.achTitle}>{ach.title}</Text>
                  <Text style={styles.achSub}>{ach.description}</Text>
                </View>
              </View>
            ))}
          </View>
        </Card>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { paddingVertical: spacing.md },
  kpiRow: { flexDirection: 'row', gap: 10, marginBottom: spacing.md },
  kpiCard: { flex: 1, padding: 12, alignItems: 'center' },
  kpiIconBox: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  kpiNum: { fontSize: 18, fontWeight: '900', color: colors.text },
  kpiLabel: { fontSize: 10, color: colors.muted, fontWeight: '700', marginTop: 2 },
  graphCard: { padding: spacing.md, marginBottom: spacing.md },
  graphHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  graphHeading: { fontSize: 11, fontWeight: '800', color: colors.muted, letterSpacing: 1.2 },
  graphSub: { fontSize: 12, color: colors.text, fontWeight: '700', marginTop: 2 },
  barChart: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 110, paddingBottom: 4 },
  barCol: { flex: 1, alignItems: 'center', gap: 4 },
  barValText: { fontSize: 9, color: colors.primary, fontWeight: '700' },
  barTrack: { width: 14, height: 75, backgroundColor: colors.background, borderRadius: radius.full, justifyContent: 'flex-end', overflow: 'hidden' },
  barFill: { width: '100%', backgroundColor: colors.primary, borderRadius: radius.full },
  barDayText: { fontSize: 10, color: colors.muted, fontWeight: '700' },
  subjectCard: { padding: spacing.md, marginBottom: spacing.md },
  sectionHeading: { fontSize: 11, fontWeight: '800', color: colors.muted, letterSpacing: 1.2, marginBottom: 12 },
  subjectRow: { marginBottom: 10 },
  subMeta: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  subName: { fontSize: 13, fontWeight: '700', color: colors.text },
  subHours: { fontSize: 11, color: colors.muted, fontWeight: '600' },
  subTrack: { height: 6, backgroundColor: colors.background, borderRadius: radius.full, overflow: 'hidden' },
  subFill: { height: '100%', backgroundColor: colors.primary, borderRadius: radius.full },
  quizCard: { padding: spacing.md, marginBottom: spacing.md },
  quizHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  quizStatsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', backgroundColor: colors.background, paddingVertical: 12, borderRadius: radius.md },
  qStat: { alignItems: 'center' },
  qStatVal: { fontSize: 18, fontWeight: '900', color: colors.primary },
  qStatLbl: { fontSize: 10, color: colors.muted, fontWeight: '700', marginTop: 2 },
  divider: { width: 1, height: 28, backgroundColor: colors.border },
  streakCard: { padding: spacing.md, marginBottom: spacing.md },
  streakHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  streakTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  streakCardTitle: { fontSize: 15, fontWeight: '800', color: colors.text },
  longestBadge: { fontSize: 11, fontWeight: '800', color: '#f97316' },
  streakDesc: { fontSize: 12, color: colors.muted, marginBottom: 10 },
  datesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  datePill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.successLight, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.full },
  datePillText: { fontSize: 10, fontWeight: '700', color: colors.success },
  achCard: { padding: spacing.md, marginBottom: spacing.lg },
  achHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  achList: { gap: 10 },
  achItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  achIcon: { width: 38, height: 38, borderRadius: radius.md, backgroundColor: colors.warningLight, alignItems: 'center', justifyContent: 'center' },
  achTitle: { fontSize: 13, fontWeight: '800', color: colors.text },
  achSub: { fontSize: 11, color: colors.muted, marginTop: 1 },
});
