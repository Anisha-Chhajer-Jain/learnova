import React, { useMemo, useRef, useState } from "react";
import {
  Animated,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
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

// ─── Drawer menu items ────────────────────────────────────────────────────────
const DRAWER_ITEMS = [
  { label: "Home",         icon: "home",           route: "/home" },
  { label: "AI Hub",       icon: "robot",          route: "/ai-assistant" },
  { label: "Notes",        icon: "sticky-note",    route: "/notes" },
  { label: "Planner",      icon: "calendar-alt",   route: "/planner" },
  { label: "Study Groups", icon: "users",          route: "/community/study-groups" },
  { label: "Progress",     icon: "chart-bar",      route: "/progress" },
  { label: "Contacts",     icon: "address-book",   route: "/contacts" },
  { label: "Notifications",icon: "bell",           route: "/notifications" },
];

// ─── Side Drawer Component ─────────────────────────────────────────────────────
function SideDrawer({ visible, onClose, router }) {
  const translateX = useRef(new Animated.Value(-280)).current;

  React.useEffect(() => {
    Animated.timing(translateX, {
      toValue: visible ? 0 : -280,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [visible]);

  if (!visible) return null;

  return (
    <View style={drawerStyles.overlay}>
      {/* Backdrop */}
      <Pressable style={drawerStyles.backdrop} onPress={onClose} />

      {/* Drawer panel */}
      <Animated.View style={[drawerStyles.panel, { transform: [{ translateX }] }]}>
        <SafeAreaView style={{ flex: 1 }} edges={["top", "left", "bottom"]}>
          {/* Logo area */}
          <View style={drawerStyles.header}>
            <View style={drawerStyles.logoBox}>
              <FontAwesome5 name="graduation-cap" size={22} color="#fff" />
            </View>
            <View>
              <Text style={drawerStyles.appName}>Learnova</Text>
              <Text style={drawerStyles.appTagline}>AI Study Planner</Text>
            </View>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
            {DRAWER_ITEMS.map((item) => (
              <Pressable
                key={item.route}
                style={({ pressed }) => [drawerStyles.item, pressed && drawerStyles.itemPressed]}
                onPress={() => { onClose(); router.push(item.route); }}
              >
                <View style={drawerStyles.itemIcon}>
                  <FontAwesome5 name={item.icon} size={15} color={colors.primary} />
                </View>
                <Text style={drawerStyles.itemLabel}>{item.label}</Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Share app */}
          <Pressable
            style={drawerStyles.shareBtn}
            onPress={() =>
              Share.share({
                title: "Learnova – AI Study Planner",
                message: "Check out Learnova – the AI-powered study planner that helps you study smarter!",
              })
            }
          >
            <FontAwesome5 name="share-alt" size={14} color={colors.primary} />
            <Text style={drawerStyles.shareText}>Share Learnova</Text>
          </Pressable>
        </SafeAreaView>
      </Animated.View>
    </View>
  );
}

// ─── Main Home Screen ─────────────────────────────────────────────────────────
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

  const [drawerOpen, setDrawerOpen] = useState(false);

  const navigateTo = (tabName) => {
    if (navigation?.navigate) {
      try { navigation.navigate(tabName); return; } catch {}
    }
    router.push(`/${tabName.toLowerCase()}`);
  };

  const dueToday = useMemo(() =>
    tasks.items
      .filter((t) => t.status !== "completed" && getDateValue(t.dueDate) === today)
      .sort((a, b) => getDateValue(a.dueDate).localeCompare(getDateValue(b.dueDate))),
    [tasks.items, today]
  );

  const todaySessions = useMemo(() =>
    plans.items
      .filter((s) => getDateValue(s.date) === today)
      .sort((a, b) => String(a.startTime).localeCompare(String(b.startTime))),
    [plans.items, today]
  );

  const completedCount = tasks.items.filter((t) => t.status === "completed").length;
  const completionRate = tasks.items.length
    ? Math.round((completedCount / tasks.items.length) * 100)
    : 0;
  const latestNotes = [...notes.items]
    .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0))
    .slice(0, 3);
  const loading = tasks.loading || plans.loading || notes.loading;
  const errors = [tasks.error, plans.error, notes.error].filter(Boolean);

  async function retryAll() {
    await Promise.all([tasks.reload(), plans.reload(), notes.reload()]);
  }

  return (
    <View style={{ flex: 1 }}>
      {/* Side Drawer */}
      <SideDrawer visible={drawerOpen} onClose={() => setDrawerOpen(false)} router={router} />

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
            title={`Hi, ${firstName(user?.name)}`}
            description="A clear plan makes room for better learning."
            action={
              <View style={styles.headerActions}>
                {/* Hamburger */}
                <Pressable
                  onPress={() => setDrawerOpen(true)}
                  style={({ pressed }) => [styles.headerBtn, pressed && { opacity: 0.7 }]}
                >
                  <FontAwesome5 name="bars" size={16} color={colors.primaryDark} />
                </Pressable>

                {/* Notifications */}
                <Pressable
                  onPress={() => router.push("/notifications")}
                  style={({ pressed }) => [styles.headerBtn, pressed && { opacity: 0.7 }]}
                >
                  <FontAwesome5 name="bell" size={16} color={colors.primaryDark} />
                  {unreadCount > 0 && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </Text>
                    </View>
                  )}
                </Pressable>
              </View>
            }
          />

          {errors.length ? <ErrorPanel message={errors[0]} onRetry={retryAll} /> : null}

          {loading && tasks.items.length === 0 && plans.items.length === 0 && notes.items.length === 0 ? (
            <LoadingState label="Preparing your study day..." />
          ) : (
            <>
              {/* Progress card */}
              <View style={styles.progressCard}>
                <View style={styles.progressHeader}>
                  <View style={styles.progressCopy}>
                    <Text style={styles.progressKicker}>YOUR MOMENTUM</Text>
                    <Text style={styles.progressTitle}>You are making progress</Text>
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

              {/* Quick Actions – uses FontAwesome5 icons instead of emoji */}
              <View style={[styles.quickActions, isCompactPhone && styles.quickActionsWrap]}>
                <QuickAction label="Deep Focus" icon="crosshairs"   compact={isCompactPhone} scale={scale} onPress={() => navigateTo("focus")} />
                <QuickAction label="AI Hub"     icon="robot"        compact={isCompactPhone} scale={scale} onPress={() => router.push("/ai-assistant")} />
                <QuickAction label="Analytics"  icon="chart-bar"    compact={isCompactPhone} scale={scale} onPress={() => router.push("/progress")} />
                <QuickAction label="Groups"     icon="users"        compact={isCompactPhone} scale={scale} onPress={() => router.push("/community/study-groups")} />
              </View>

              <SectionTitle title="Today's timetable"  action="Planner"   onPress={() => navigateTo("planner")} />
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
                  <Text style={[styles.priority, task.priority === "High" && styles.highPriority]}>
                    {task.priority}
                  </Text>
                </View>
              )) : (
                <EmptyState title="Nothing due today" description="You are clear for now." />
              )}

              <SectionTitle title="Recent notes" action="All notes" onPress={() => navigateTo("notes")} />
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
    </View>
  );
}

function firstName(name) {
  return name?.trim().split(/\s+/)[0] || "Student";
}

function SectionTitle({ title, action, onPress }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Pressable onPress={onPress}>
        <Text style={styles.sectionAction}>{action}</Text>
      </Pressable>
    </View>
  );
}

function QuickAction({ label, icon, onPress, compact, scale }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.quickAction,
        compact && styles.quickActionHalf,
        pressed && styles.pressedCard,
      ]}
    >
      <FontAwesome5 name={icon} size={scale ? scale(18) : 18} color={colors.primary} />
      <Text style={[styles.quickLabel, scale && { fontSize: scale(11) }]}>{label}</Text>
    </Pressable>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 32 },

  headerActions: { flexDirection: "row", gap: 8 },
  headerBtn: {
    backgroundColor: "#eeedff",
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 10,
    position: "relative",
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: colors.danger,
    borderRadius: 999,
    minWidth: 18,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  badgeText: { color: "#fff", fontSize: 9, fontWeight: "800" },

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
  quickAction: {
    flex: 1,
    minHeight: 86,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  quickActionHalf: { flexBasis: "47%", minWidth: 130 },
  quickLabel: { color: colors.text, fontSize: 11, fontWeight: "700", marginTop: 8 },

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
  taskDot: { width: 7, height: 7, borderRadius: 5, backgroundColor: colors.secondary || "#7c3aed" },
  priority: { color: colors.muted, backgroundColor: "#f2f3f8", borderRadius: 7, paddingVertical: 4, paddingHorizontal: 7, fontSize: 9, fontWeight: "700" },
  highPriority: { color: "#b34637", backgroundColor: "#fff0eb" },

  noteRow: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.surface, padding: 13, marginBottom: 8 },
  noteIcon: { width: 34, height: 34, borderRadius: 11, color: colors.primary, backgroundColor: "#f0efff", textAlign: "center", textAlignVertical: "center", fontSize: 13, fontWeight: "800", overflow: "hidden", paddingTop: 8 },
  wideGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  wideGridItem: { flexBasis: "48%", flexGrow: 1 },
  pressedCard: { opacity: 0.85, transform: [{ scale: 0.985 }] },
});

// ─── Drawer Styles ────────────────────────────────────────────────────────────
const drawerStyles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
    flexDirection: "row",
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  panel: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 272,
    backgroundColor: colors.surface || "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 20,
    paddingTop: 24,
    backgroundColor: colors.primary,
  },
  logoBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  appName: { color: "#fff", fontSize: 18, fontWeight: "800" },
  appTagline: { color: "rgba(255,255,255,0.75)", fontSize: 11, marginTop: 2 },

  item: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 14,
  },
  itemPressed: { backgroundColor: colors.background || "#f5f6fa" },
  itemIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.primaryLight || "#ede9fe",
    alignItems: "center",
    justifyContent: "center",
  },
  itemLabel: { fontSize: 14, fontWeight: "600", color: colors.text },

  shareBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    margin: 16,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  shareText: { fontSize: 13, fontWeight: "700", color: colors.primary },
});
