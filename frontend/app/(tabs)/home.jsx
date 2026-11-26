import React, { useMemo } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { FontAwesome5 } from "@expo/vector-icons";
import { useAuth } from "../../context/AuthContext";
import { useNotifications } from "../../context/NotificationContext";
import useRemoteList from "../../hooks/useRemoteList";
import useResponsive from "../../hooks/useResponsive";
import { formatDateLabel, getDateValue, getTodayValue } from "../../utils/dates";
import { EmptyState, ErrorPanel, LoadingState } from "../../components/FeedbackPanel";
import ScreenHeader from "../../components/ScreenHeader";
import colors from "../../constants/theme";

export default function HomeScreen({ navigation }) {
  const router = useRouter();
  const { user } = useAuth();
  const { unreadCount } = useNotifications();
  const { horizontalPadding, centeredContainer, isCompactPhone, isWide, scale } = useResponsive();
  const userId = user?.id || user?._id;
  const tasks = useRemoteList("/tasks", "tasks", userId);
  const plans = useRemoteList("/study-sessions", "studySessions", userId);
  const notes = useRemoteList("/notes", "notes", userId);
  const today = getTodayValue();

  const navigateTo = (tabName) => {
    if (navigation?.navigate) {
      try {
        navigation.navigate(tabName);
        return;
      } catch {}
    }
    router.push(`/${tabName.toLowerCase()}`);
  };

  const dueToday = useMemo(() => tasks.items
    .filter((task) => task.status !== "completed" && getDateValue(task.dueDate) === today)
    .sort((a, b) => getDateValue(a.dueDate).localeCompare(getDateValue(b.dueDate))), [tasks.items, today]);

  const todaySessions = useMemo(() => plans.items
    .filter((session) => getDateValue(session.date) === today)
    .sort((a, b) => String(a.startTime).localeCompare(String(b.startTime))), [plans.items, today]);

  const completedCount = tasks.items.filter((task) => task.status === "completed").length;
  const completionRate = tasks.items.length ? Math.round((completedCount / tasks.items.length) * 100) : 0;
  const latestNotes = [...notes.items]
    .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0))
    .slice(0, 3);
  const loading = tasks.loading || plans.loading || notes.loading;
  const errors = [tasks.error, plans.error, notes.error].filter(Boolean);

  async function retryAll() {
    await Promise.all([tasks.reload(), plans.reload(), notes.reload()]);
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingHorizontal: horizontalPadding },
          centeredContainer,
        ]}
      >
        <ScreenHeader
          eyebrow={formatDateLabel(today)}
          title={`Hi, ${firstName(user?.name)} 👋`}
          description="A clear plan makes room for better learning."
          action={
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push("/notifications")}
              style={({ pressed }) => [
                {
                  backgroundColor: "#eeedff",
                  borderRadius: 14,
                  paddingHorizontal: 13,
                  paddingVertical: 10,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                },
                pressed && styles.pressedCard,
              ]}
            >
              <FontAwesome5 name="bell" size={16} color={colors.primaryDark} />
              {unreadCount > 0 ? (
                <View
                  style={{
                    backgroundColor: colors.danger,
                    borderRadius: 999,
                    minWidth: 18,
                    height: 18,
                    alignItems: "center",
                    justifyContent: "center",
                    paddingHorizontal: 5,
                  }}
                >
                  <Text style={{ color: "#fff", fontSize: 10, fontWeight: "800" }}>
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          }
        />

        {errors.length ? <ErrorPanel message={errors[0]} onRetry={retryAll} /> : null}

        {loading && tasks.items.length === 0 && plans.items.length === 0 && notes.items.length === 0 ? (
          <LoadingState label="Preparing your study day..." />
        ) : (
          <>
            <View style={styles.progressCard}>
              <View style={styles.progressHeader}>
                <View style={styles.progressCopy}>
                  <Text style={styles.progressKicker}>YOUR MOMENTUM</Text>
                  <Text style={styles.progressTitle}>You’re making progress</Text>
                </View>
                <Text style={styles.percent}>{completionRate}%</Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${completionRate}%` }]} />
              </View>
              <Text style={styles.progressCaption}>
                {completedCount} of {tasks.items.length} assignments completed
              </Text>
            </View>

            <View style={[styles.quickActions, isCompactPhone && styles.quickActionsWrap]}>
              <QuickAction label="Deep Focus" symbol="◎" compact={isCompactPhone} scale={scale} onPress={() => navigateTo("focus")} />
              <QuickAction label="Add a task" symbol="+" compact={isCompactPhone} scale={scale} onPress={() => navigateTo("tasks")} />
              <QuickAction label="Plan study" symbol="◷" compact={isCompactPhone} scale={scale} onPress={() => navigateTo("planner")} />
              <QuickAction label="Write a note" symbol="✎" compact={isCompactPhone} scale={scale} onPress={() => navigateTo("notes")} />
            </View>

            <SectionTitle title="Today’s timetable" action="Planner" onPress={() => navigateTo("planner")} />
            {todaySessions.length ? todaySessions.slice(0, 4).map((session) => (
              <View key={session._id} style={styles.rowCard}>
                <View style={styles.timePill}><Text style={styles.timeText}>{session.startTime}</Text></View>
                <View style={styles.rowContent}>
                  <Text style={styles.rowTitle}>{session.subject}</Text>
                  <Text style={styles.rowMeta}>{session.startTime} – {session.endTime}</Text>
                </View>
              </View>
            )) : (
              <EmptyState title="No study sessions today" description="Add a focused session to your planner." />
            )}

            <SectionTitle title="Assignments due today" action="Tasks" onPress={() => navigateTo("tasks")} />
            {dueToday.length ? dueToday.slice(0, 4).map((task) => (
              <View key={task._id} style={styles.taskRow}>
                <View style={styles.taskDot} />
                <Text numberOfLines={1} style={styles.rowTitle}>{task.title}</Text>
                <Text style={[styles.priority, task.priority === "High" && styles.highPriority]}>{task.priority}</Text>
              </View>
            )) : (
              <EmptyState title="Nothing due today" description="You’re clear for now. Check your upcoming tasks when you’re ready." />
            )}

            <SectionTitle title="Recently updated notes" action="All notes" onPress={() => navigateTo("notes")} />
            {latestNotes.length ? (
              <View style={isWide && styles.wideGrid}>
                {latestNotes.map((note) => (
                  <Pressable
                    key={note._id}
                    onPress={() => navigateTo("notes")}
                    style={({ pressed }) => [
                      styles.noteRow,
                      isWide && styles.wideGridItem,
                      pressed && styles.pressedCard,
                    ]}
                  >
                    <Text style={styles.noteIcon}>N</Text>
                    <View style={styles.rowContent}>
                      <Text numberOfLines={1} style={styles.rowTitle}>{note.title}</Text>
                      <Text style={styles.rowMeta}>{note.subject || "General"}</Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            ) : (
              <EmptyState title="Your notes will show up here" description="Create a note after your next class." />
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function firstName(name) {
  return name?.trim().split(/\s+/)[0] || "Student";
}

function SectionTitle({ title, action, onPress }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Pressable accessibilityRole="button" onPress={onPress}>
        <Text style={styles.sectionAction}>{action}</Text>
      </Pressable>
    </View>
  );
}

function QuickAction({ label, symbol, onPress, compact, scale }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.quickAction,
        compact && styles.quickActionHalf,
        pressed && styles.pressedCard,
      ]}
    >
      <Text style={[styles.quickSymbol, scale && { fontSize: scale(21) }]}>{symbol}</Text>
      <Text style={[styles.quickLabel, scale && { fontSize: scale(11) }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 32 },
  progressCard: { backgroundColor: colors.primary, borderRadius: 20, padding: 18, marginBottom: 16 },
  progressHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  progressCopy: { flex: 1, minWidth: 0 },
  progressKicker: { color: "#d9d4ff", fontSize: 9, fontWeight: "800", letterSpacing: 1.4 },
  progressTitle: { color: "#fff", fontSize: 15, fontWeight: "700", marginTop: 6 },
  percent: { color: "#fff", fontSize: 25, fontWeight: "800" },
  progressTrack: { height: 7, borderRadius: 10, backgroundColor: "rgba(255,255,255,0.24)", marginTop: 18, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 10, backgroundColor: "#fff" },
  progressCaption: { color: "#e7e4ff", fontSize: 11, marginTop: 8 },
  quickActions: { flexDirection: "row", gap: 9, marginBottom: 24 },
  quickActionsWrap: { flexWrap: "wrap" },
  quickAction: { flex: 1, minHeight: 86, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, padding: 12, justifyContent: "space-between" },
  quickActionHalf: { flexBasis: "47%", minWidth: 130 },
  quickSymbol: { color: colors.primary, fontSize: 22, fontWeight: "600" },
  quickLabel: { color: colors.text, fontSize: 11, fontWeight: "700" },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 7, marginBottom: 11 },
  sectionTitle: { color: colors.text, fontSize: 15, fontWeight: "800" },
  sectionAction: { color: colors.primary, fontSize: 11, fontWeight: "700" },
  rowCard: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 15, backgroundColor: colors.surface, padding: 13, marginBottom: 8 },
  timePill: { backgroundColor: "#f0efff", borderRadius: 10, paddingHorizontal: 9, paddingVertical: 8 },
  timeText: { color: colors.primaryDark, fontSize: 11, fontWeight: "800" },
  rowContent: { flex: 1 },
  rowTitle: { color: colors.text, fontSize: 13, fontWeight: "700", flex: 1 },
  rowMeta: { color: colors.muted, fontSize: 10, marginTop: 3 },
  taskRow: { flexDirection: "row", alignItems: "center", gap: 9, borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.surface, padding: 13, marginBottom: 8 },
  taskDot: { width: 7, height: 7, borderRadius: 5, backgroundColor: colors.secondary },
  priority: { color: colors.muted, backgroundColor: "#f2f3f8", borderRadius: 7, paddingVertical: 4, paddingHorizontal: 7, fontSize: 9, fontWeight: "700" },
  highPriority: { color: "#b34637", backgroundColor: "#fff0eb" },
  noteRow: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.surface, padding: 13, marginBottom: 8 },
  noteIcon: { width: 34, height: 34, borderRadius: 11, color: colors.primary, backgroundColor: "#f0efff", textAlign: "center", textAlignVertical: "center", fontSize: 13, fontWeight: "800", overflow: "hidden", paddingTop: 8 },
  wideGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  wideGridItem: { flexBasis: "48%", flexGrow: 1 },
  pressedCard: { opacity: 0.85, transform: [{ scale: 0.985 }] },
});
