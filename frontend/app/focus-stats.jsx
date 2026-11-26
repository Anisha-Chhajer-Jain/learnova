import React, { useCallback, useEffect, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { FontAwesome5 } from "@expo/vector-icons";
import api from "../services/api";
import useResponsive from "../hooks/useResponsive";
import {
  computeLocalFocusStats,
  loadLocalFocusHistory,
  loadSyncQueue,
  saveLocalFocusHistory,
  syncPendingFocusSessions,
} from "../services/focusStorage";
import { EmptyState, LoadingState } from "../components/FeedbackPanel";
import ScreenHeader from "../components/ScreenHeader";
import colors from "../constants/theme";

export default function FocusStatsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { horizontalPadding, centeredContainer, isCompactPhone } = useResponsive();
  const tileWidth = isCompactPhone ? "47%" : "31%";
  const filterStudySessionId = params?.studySessionId ? String(params.studySessionId) : null;

  const [stats, setStats] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      await syncPendingFocusSessions().catch(() => {});
      const queue = await loadSyncQueue();
      setPendingCount(queue.length);

      const listUrl = filterStudySessionId
        ? `/focus-sessions?studySessionId=${filterStudySessionId}`
        : "/focus-sessions?limit=50";

      const [statsRes, listRes] = await Promise.all([
        api.get("/focus-sessions/stats"),
        api.get(listUrl),
      ]);

      const remoteSessions = listRes.data?.focusSessions || [];
      if (!filterStudySessionId) {
        await saveLocalFocusHistory(remoteSessions);
      }
      setSessions(remoteSessions);
      setStats(statsRes.data?.stats || computeLocalFocusStats(remoteSessions));
    } catch {
      // Offline fallback from local saved history
      const localHistory = await loadLocalFocusHistory();
      const filtered = filterStudySessionId
        ? localHistory.filter((s) => String(s.studySessionId) === filterStudySessionId)
        : localHistory;
      const queue = await loadSyncQueue();
      setPendingCount(queue.length);
      setSessions(filtered);
      setStats(computeLocalFocusStats(localHistory));
    } finally {
      setLoading(false);
    }
  }, [filterStudySessionId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleManualSync() {
    setSyncing(true);
    await syncPendingFocusSessions().catch(() => {});
    await loadData();
    setSyncing(false);
  }

  const maxDayMinutes = Math.max(
    1,
    ...(stats?.dailyBreakdown || []).map((d) => d.minutes || 0),
  );
  const maxSubjectMinutes = Math.max(
    1,
    ...(stats?.subjectStats || []).map((s) => s.minutes || 0),
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={[styles.container, { paddingHorizontal: horizontalPadding }, centeredContainer]}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadData} />}
      >
        <ScreenHeader
          eyebrow={filterStudySessionId ? "Planner Focus History" : "Focus Analytics"}
          title="Focus Statistics"
          description="Real-time metrics computed from your completed and interrupted focus sessions."
          action={
            <Pressable
              accessibilityRole="button"
              onPress={() => router.back()}
              style={styles.backChip}
            >
              <FontAwesome5 name="arrow-left" size={12} color={colors.primary} />
              <Text style={styles.backChipText}>Back</Text>
            </Pressable>
          }
        />

        {pendingCount > 0 ? (
          <Pressable onPress={handleManualSync} style={styles.syncBanner}>
            <Text style={styles.syncText}>
              {pendingCount} offline session{pendingCount > 1 ? "s" : ""} waiting to sync
            </Text>
            <Text style={styles.syncAction}>{syncing ? "Syncing..." : "Sync Now"}</Text>
          </Pressable>
        ) : null}

        {loading && !stats ? (
          <LoadingState label="Loading focus analytics..." />
        ) : (
          <>
            {/* Streak & Key KPIs */}
            <View style={styles.kpiGrid}>
              <StatTile label="Total Focused" value={`${stats?.totalFocusedMinutes || 0}m`} width={tileWidth} accent />
              <StatTile label="Today" value={`${stats?.dailyFocusMinutes || 0}m`} width={tileWidth} />
              <StatTile label="This Week" value={`${stats?.weeklyFocusMinutes || 0}m`} width={tileWidth} />
              <StatTile label="Current Streak" value={`${stats?.currentStreak || 0}d`} width={tileWidth} />
              <StatTile label="Best Streak" value={`${stats?.bestStreak || 0}d`} width={tileWidth} />
              <StatTile label="Longest" value={`${stats?.longestSessionMinutes || 0}m`} width={tileWidth} />
            </View>

            <View style={styles.summaryStrip}>
              <MiniMetric label="Total" value={stats?.totalSessions || 0} />
              <MiniMetric label="Completed" value={stats?.completedSessions || 0} color={colors.success} />
              <MiniMetric label="Interrupted" value={stats?.interruptedSessions || 0} color={colors.danger} />
              <MiniMetric label="Avg" value={`${stats?.averageSessionDuration || 0}m`} />
            </View>

            {/* 7-Day Bar Chart */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Last 7 Days</Text>
              <View style={styles.chartRow}>
                {(stats?.dailyBreakdown || []).map((day) => {
                  const pct = Math.round(((day.minutes || 0) / maxDayMinutes) * 100);
                  return (
                    <View key={day.date} style={styles.barCol}>
                      <Text style={styles.barValue}>{day.minutes > 0 ? `${day.minutes}m` : ""}</Text>
                      <View style={styles.barTrack}>
                        <View
                          style={[
                            styles.barFill,
                            { height: `${Math.max(day.minutes > 0 ? 10 : 0, pct)}%` },
                          ]}
                        />
                      </View>
                      <Text style={styles.barLabel}>{day.label}</Text>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* Subject Breakdown */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Subject-Wise Focus Time</Text>
              {stats?.subjectStats?.length ? (
                stats.subjectStats.map((item) => {
                  const widthPct = Math.max(6, Math.round((item.minutes / maxSubjectMinutes) * 100));
                  return (
                    <View key={item.subject} style={styles.subjectRow}>
                      <View style={styles.subjectHeader}>
                        <Text style={styles.subjectName}>{item.subject}</Text>
                        <Text style={styles.subjectMeta}>
                          {item.minutes}m • {item.completed}/{item.sessions} completed
                        </Text>
                      </View>
                      <View style={styles.progressTrack}>
                        <View style={[styles.progressFill, { width: `${widthPct}%` }]} />
                      </View>
                    </View>
                  );
                })
              ) : (
                <Text style={styles.mutedText}>Complete a focus session to see subject breakdown.</Text>
              )}
            </View>

            {/* Recent Focus History */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                {filterStudySessionId ? "Linked Focus History" : "Recent Focus Sessions"}
              </Text>
              {sessions.length ? (
                sessions.slice(0, 20).map((item) => (
                  <View key={item._id || item.clientSessionId} style={styles.historyRow}>
                    <View style={styles.historyCopy}>
                      <Text style={styles.historySubject}>{item.subject || "General Study"}</Text>
                      {item.task ? <Text style={styles.historyTask}>{item.task}</Text> : null}
                      <Text style={styles.historyDate}>
                        {new Date(item.startTime).toLocaleDateString()} •{" "}
                        {item.actualDuration || 0}m / {item.plannedDuration}m planned
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.statusPill,
                        item.status === "completed" ? styles.statusDone : styles.statusInterrupted,
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          item.status === "completed"
                            ? styles.statusDoneText
                            : styles.statusInterruptedText,
                        ]}
                      >
                        {item.status}
                      </Text>
                    </View>
                  </View>
                ))
              ) : (
                <EmptyState
                  title="No focus sessions yet"
                  description="Start your first Deep Focus session to track your study hours and streaks."
                />
              )}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function StatTile({ label, value, accent, width = "31%" }) {
  return (
    <View style={[styles.tile, { width }, accent && styles.tileAccent]}>
      <Text style={[styles.tileLabel, accent && styles.tileLabelAccent]}>{label}</Text>
      <Text style={[styles.tileValue, accent && styles.tileValueAccent]}>{value}</Text>
    </View>
  );
}

function MiniMetric({ label, value, color }) {
  return (
    <View style={styles.miniItem}>
      <Text style={[styles.miniValue, color ? { color } : null]}>{value}</Text>
      <Text style={styles.miniLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { padding: 20, paddingBottom: 36 },
  backChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#eeedff",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  backChipText: { color: colors.primaryDark, fontSize: 12, fontWeight: "800" },
  syncBanner: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fff8e6",
    borderColor: "#fde68a",
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  syncText: { color: "#92400e", fontSize: 12, fontWeight: "700" },
  syncAction: { color: colors.primaryDark, fontSize: 12, fontWeight: "800" },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 12 },
  tile: {
    width: "31%",
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 13,
  },
  tileAccent: { backgroundColor: colors.primary, borderColor: colors.primary },
  tileLabel: { color: colors.muted, fontSize: 11, fontWeight: "700" },
  tileLabelAccent: { color: "#e4e0ff" },
  tileValue: { color: colors.text, fontSize: 20, fontWeight: "800", marginTop: 4 },
  tileValueAccent: { color: "#ffffff" },
  summaryStrip: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
    marginBottom: 14,
  },
  miniItem: { flex: 1, alignItems: "center" },
  miniValue: { color: colors.text, fontSize: 17, fontWeight: "800" },
  miniLabel: { color: colors.muted, fontSize: 11, fontWeight: "600", marginTop: 2 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 14,
  },
  cardTitle: { color: colors.text, fontSize: 14, fontWeight: "800", marginBottom: 12 },
  chartRow: { flexDirection: "row", alignItems: "flex-end", height: 132, gap: 8 },
  barCol: { flex: 1, alignItems: "center", height: "100%", justifyContent: "flex-end" },
  barValue: { color: colors.muted, fontSize: 10, fontWeight: "700", marginBottom: 4 },
  barTrack: {
    width: "70%",
    height: 84,
    backgroundColor: "#f0efff",
    borderRadius: 8,
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  barFill: { width: "100%", backgroundColor: colors.primary, borderRadius: 8 },
  barLabel: { color: colors.muted, fontSize: 11, fontWeight: "700", marginTop: 6 },
  subjectRow: { marginBottom: 12 },
  subjectHeader: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 4, marginBottom: 5 },
  subjectName: { color: colors.text, fontSize: 13, fontWeight: "700", flexShrink: 1 },
  subjectMeta: { color: colors.muted, fontSize: 11, fontWeight: "600" },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: "#efedff",
    overflow: "hidden",
  },
  progressFill: { height: "100%", backgroundColor: colors.primary, borderRadius: 999 },
  mutedText: { color: colors.muted, fontSize: 12 },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f7",
    gap: 10,
  },
  historyCopy: { flex: 1 },
  historySubject: { color: colors.text, fontSize: 13, fontWeight: "800" },
  historyTask: { color: colors.muted, fontSize: 12, marginTop: 2 },
  historyDate: { color: colors.muted, fontSize: 11, marginTop: 3 },
  statusPill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  statusDone: { backgroundColor: "#e8f7f1" },
  statusInterrupted: { backgroundColor: "#fff1f3" },
  statusText: { fontSize: 10, fontWeight: "800", textTransform: "capitalize" },
  statusDoneText: { color: colors.success },
  statusInterruptedText: { color: colors.danger },
});
