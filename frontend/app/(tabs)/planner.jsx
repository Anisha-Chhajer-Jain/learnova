import React, { useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import { useNotifications } from "../../context/NotificationContext";
import useRemoteList from "../../hooks/useRemoteList";
import useResponsive from "../../hooks/useResponsive";
import { getApiErrorMessage } from "../../services/api";
import { formatDateLabel, getDateValue, getTodayValue } from "../../utils/dates";
import ActionButton from "../../components/ActionButton";
import AppDialog from "../../components/AppDialog";
import { EmptyState, ErrorPanel, LoadingState } from "../../components/FeedbackPanel";
import RecordFormModal from "../../components/RecordFormModal";
import ScreenHeader from "../../components/ScreenHeader";
import colors from "../../constants/theme";

const CATEGORIES = ["Study", "Lecture", "Assignment", "Exam", "Exam Prep", "Revision"];
const PRIORITIES = ["Low", "Medium", "High"];

const emptySession = {
  subject: "",
  description: "",
  date: getTodayValue(),
  startTime: "16:00",
  endTime: "17:00",
  location: "",
  category: "Study",
  priority: "Medium",
};

export default function PlannerScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { horizontalPadding, centeredContainer, columns } = useResponsive();
  const { rescheduleExamReminders, cancelExamReminders } = useNotifications();
  const userId = user?.id || user?._id || "workspace";
  const { items: sessions, loading, error, reload, save, remove } =
    useRemoteList("/study-sessions", "studySessions", userId);

  const [sessionForm, setSessionForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [dialog, setDialog] = useState(null);

  const today = getTodayValue();

  const sortedSessions = useMemo(() => {
    return [...sessions].sort((a, b) => {
      const dateCmp = getDateValue(a.date).localeCompare(getDateValue(b.date));
      if (dateCmp !== 0) return dateCmp;
      return String(a.startTime || "").localeCompare(String(b.startTime || ""));
    });
  }, [sessions]);

  function openForm(session) {
    setFormError("");
    setEditingId(session?._id ?? null);
    setSessionForm(session ? {
      subject: session.subject || "",
      description: session.description || "",
      date: getDateValue(session.date) || getTodayValue(),
      startTime: session.startTime || "16:00",
      endTime: session.endTime || "17:00",
      location: session.location || "",
      category: session.category || "Study",
      priority: session.priority || "Medium",
    } : { ...emptySession, date: getTodayValue() });
  }

  async function saveSession(values) {
    if (!values.subject?.trim()) {
      setFormError("Please enter a subject name.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      const response = await save(values, editingId);
      const savedSession = response?.studySession || response?.session;
      if (savedSession) {
        await rescheduleExamReminders(savedSession);
      }
      setSessionForm(null);
      setEditingId(null);
    } catch (requestError) {
      setFormError(getApiErrorMessage(requestError, "Could not save this study session."));
    } finally {
      setSaving(false);
    }
  }

  function startFocusFromSession(session) {
    const plannedMinutes = getPlannedMinutes(session.startTime, session.endTime);
    router.push({
      pathname: "/focus",
      params: {
        studySessionId: session._id,
        subject: session.subject || "",
        task: session.description || "",
        plannedMinutes: String(plannedMinutes),
      },
    });
  }

  function viewFocusHistory(session) {
    router.push({
      pathname: "/focus-stats",
      params: { studySessionId: session._id },
    });
  }

  function confirmDelete(session) {
    setDialog({
      title: "Remove session?",
      message: `“${session.subject}” on ${formatDateLabel(session.date)} will be removed.`,
      confirmLabel: "Remove",
      onConfirm: async () => {
        setDialog(null);
        try {
          await remove(session._id);
          await cancelExamReminders(session._id);
        } catch (requestError) {
          setDialog({ title: "Could not remove session", message: getApiErrorMessage(requestError) });
        }
      },
    });
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={[styles.container, { paddingHorizontal: horizontalPadding }, centeredContainer]}>
        <ScreenHeader
          eyebrow="Study Timetable"
          title="Planner"
          description="Build focused study habits with scheduled sessions."
          action={<View style={styles.addButton}><ActionButton title="+ Plan" onPress={() => openForm()} /></View>}
        />

        {error ? <ErrorPanel message={error} onRetry={reload} /> : null}

        {loading && sessions.length === 0 ? (
          <LoadingState label="Loading study timetable..." />
        ) : sortedSessions.length === 0 ? (
          <EmptyState
            title="No study sessions planned"
            description="Add your first focused study session using the + Plan button."
          />
        ) : (
          <FlatList
            key={`planner-cols-${columns}`}
            data={sortedSessions}
            numColumns={columns}
            columnWrapperStyle={columns > 1 ? { gap: 12 } : undefined}
            keyExtractor={(item) => item._id || String(item.id)}
            contentContainerStyle={styles.list}
            refreshing={loading}
            onRefresh={reload}
            renderItem={({ item }) => (
              <View style={columns > 1 ? { flex: 1 } : undefined}>
                <SessionCard
                  session={item}
                  today={today}
                  onStartFocus={() => startFocusFromSession(item)}
                  onViewHistory={() => viewFocusHistory(item)}
                  onEdit={() => openForm(item)}
                  onDelete={() => confirmDelete(item)}
                />
              </View>
            )}
          />
        )}
      </View>

      {sessionForm ? (
        <RecordFormModal
          key={editingId || "new-session"}
          title={editingId ? "Edit study session" : "Schedule study session"}
          initialValues={sessionForm}
          fields={[
            { key: "subject", label: "Subject", placeholder: "e.g. Physics", maxLength: 100 },
            { key: "description", label: "Topic or Goal", placeholder: "e.g. Solve textbook exercises 1-10", multiline: true, maxLength: 500 },
            { key: "date", label: "Date", placeholder: "YYYY-MM-DD" },
            { key: "startTime", label: "Start time", placeholder: "e.g. 16:00" },
            { key: "endTime", label: "End time", placeholder: "e.g. 17:30" },
            { key: "location", label: "Location / Room (optional)", placeholder: "e.g. Hall B-204" },
            { key: "category", label: "Type", type: "choice", options: CATEGORIES },
            { key: "priority", label: "Priority", type: "choice", options: PRIORITIES },
          ]}
          onClose={() => setSessionForm(null)}
          onSave={saveSession}
          saving={saving}
          error={formError}
        />
      ) : null}

      <AppDialog
        visible={Boolean(dialog)}
        title={dialog?.title}
        message={dialog?.message}
        confirmLabel={dialog?.confirmLabel}
        onCancel={() => setDialog(null)}
        onConfirm={dialog?.onConfirm}
      />
    </SafeAreaView>
  );
}

function getPlannedMinutes(startTime, endTime) {
  const parse = (value) => {
    const match = String(value || "").match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return null;
    return Number(match[1]) * 60 + Number(match[2]);
  };
  const start = parse(startTime);
  const end = parse(endTime);
  if (start !== null && end !== null && end > start) {
    return Math.min(480, end - start);
  }
  return 60;
}

function SessionCard({ session, today, onStartFocus, onViewHistory, onEdit, onDelete }) {
  const isToday = getDateValue(session.date) === today;
  const plannedMins = getPlannedMinutes(session.startTime, session.endTime);
  const actualMins = Math.round(Number(session.actualFocusedMinutes) || 0);
  const isCompleted = session.status === "completed";

  return (
    <View style={[styles.card, isToday && styles.todayCard]}>
      <View style={styles.cardHeader}>
        <View style={styles.timePill}>
          <Text style={styles.timeText}>{session.startTime || "Anytime"}</Text>
          {session.endTime ? <Text style={styles.endTimeText}>– {session.endTime}</Text> : null}
        </View>
        <View style={styles.cardCopy}>
          <Text style={styles.subject} numberOfLines={1}>{session.subject}</Text>
          <Text style={styles.dateText}>{formatDateLabel(session.date)}{isToday ? " (Today)" : ""}</Text>
        </View>
        <View style={[styles.badge, isCompleted && styles.completedBadge]}>
          <Text style={[styles.badgeText, isCompleted && styles.completedBadgeText]}>
            {isCompleted ? "Completed" : (session.category || "Study")}
          </Text>
        </View>
      </View>
      {session.description ? (
        <Text style={styles.description} numberOfLines={2}>{session.description}</Text>
      ) : null}
      <View style={styles.focusProgressRow}>
        <Text style={styles.focusProgressText}>
          Focused: {actualMins}m / {plannedMins}m planned
        </Text>
        <Pressable onPress={onViewHistory} hitSlop={8}>
          <Text style={styles.historyLinkText}>Focus History</Text>
        </Pressable>
      </View>
      <View style={styles.actions}>
        <Pressable onPress={onStartFocus} style={styles.focusPillBtn} hitSlop={6}>
          <Text style={styles.focusPillText}>Start Focus</Text>
        </Pressable>
        <View style={styles.rightActions}>
          <Pressable onPress={onEdit} hitSlop={8}>
            <Text style={styles.actionText}>Edit</Text>
          </Pressable>
          <Pressable onPress={onDelete} hitSlop={8}>
            <Text style={[styles.actionText, styles.dangerText]}>Delete</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background || "#f8f9fc" },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 16 },
  addButton: { width: 84 },
  list: { paddingBottom: 28, gap: 12 },
  card: { borderWidth: 1, borderColor: colors.border || "#e0e0e0", borderRadius: 17, backgroundColor: colors.surface || "#fff", padding: 15, marginBottom: 10 },
  todayCard: { borderColor: colors.primary || "#4f46e5", borderWidth: 1.5 },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  timePill: { backgroundColor: "#f0efff", borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8, alignItems: "center" },
  timeText: { color: colors.primaryDark || "#2d2580", fontSize: 13, fontWeight: "800" },
  endTimeText: { color: colors.muted || "#666", fontSize: 10 },
  cardCopy: { flex: 1, minWidth: 0 },
  subject: { color: colors.text || "#1a1a2e", fontSize: 15, fontWeight: "800" },
  dateText: { color: colors.muted || "#666", fontSize: 11, marginTop: 2 },
  badge: { backgroundColor: "#f2f3f8", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  badgeText: { color: colors.muted || "#666", fontSize: 10, fontWeight: "700" },
  completedBadge: { backgroundColor: "#e8f7f1" },
  completedBadgeText: { color: colors.success || "#168a68" },
  description: { color: colors.muted || "#666", fontSize: 12, lineHeight: 18, marginTop: 10 },
  focusProgressRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8, marginTop: 10 },
  focusProgressText: { color: colors.muted || "#666", fontSize: 11, fontWeight: "600" },
  historyLinkText: { color: colors.primary || "#4f46e5", fontSize: 11, fontWeight: "700" },
  actions: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10, marginTop: 12, borderTopWidth: 1, borderTopColor: "#f0f0f5", paddingTop: 10 },
  focusPillBtn: { backgroundColor: "#eeedff", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6 },
  focusPillText: { color: colors.primaryDark || "#2d2580", fontSize: 12, fontWeight: "800" },
  rightActions: { flexDirection: "row", gap: 18 },
  actionText: { color: colors.primary || "#4f46e5", fontSize: 12, fontWeight: "700" },
  dangerText: { color: colors.danger || "#d9383a" },
});
