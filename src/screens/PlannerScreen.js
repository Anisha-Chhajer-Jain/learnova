import { useMemo, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import useRemoteList from "../hooks/useRemoteList";
import api, { getApiErrorMessage } from "../services/api";
import { formatDateLabel, getDateValue, getTodayValue } from "../utils/dates";
import { cancelSessionReminder, scheduleSessionReminder } from "../features/notifications/notificationService";
import FocusTimer from "../features/planner/FocusTimer";
import ActionButton from "../components/ActionButton";
import { EmptyState, ErrorPanel, LoadingState } from "../components/FeedbackPanel";
import RecordFormModal from "../components/RecordFormModal";
import ScreenHeader from "../components/ScreenHeader";
import colors from "../theme/colors";

const VIEWS = ["Day", "Week", "Month", "All"];
const STATUS_FILTERS = ["All", "Planned", "Completed", "Missed"];
const PRIORITIES = ["Low", "Medium", "High"];
const SESSION_TYPES = ["Revision", "Practice", "Reading", "Assignment", "Exam Preparation"];
const REMINDER_OPTIONS = ["None", "5 minutes", "10 minutes", "15 minutes", "30 minutes"];

function makeSessionForm(session) {
  if (!session) {
    return {
      title: "",
      subject: "",
      description: "",
      date: getTodayValue(),
      startTime: "16:00",
      endTime: "17:00",
      category: "Study",
      priority: "Medium",
      sessionType: "Revision",
      notes: "",
      reminder: "None",
    };
  }
  return {
    title: session.title || session.subject,
    subject: session.subject,
    description: session.description || "",
    date: getDateValue(session.date),
    startTime: session.startTime,
    endTime: session.endTime,
    category: session.category || "Study",
    priority: session.priority || "Medium",
    sessionType: session.sessionType || "Revision",
    notes: session.notes || "",
    reminder: session.reminderMinutes ? `${session.reminderMinutes} minutes` : "None",
  };
}

function getWeekRange(dateValue) {
  const [year, month, day] = dateValue.split("-").map(Number);
  const start = new Date(year, month - 1, day);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return [toDateValue(start), toDateValue(end)];
}

function toDateValue(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function getMonthDays(monthValue) {
  const [year, month] = monthValue.split("-").map(Number);
  const firstDay = new Date(year, month - 1, 1);
  const offset = (firstDay.getDay() + 6) % 7;
  const totalDays = new Date(year, month, 0).getDate();
  return [
    ...Array(offset).fill(null),
    ...Array.from({ length: totalDays }, (_, index) =>
      `${year}-${String(month).padStart(2, "0")}-${String(index + 1).padStart(2, "0")}`
    ),
  ];
}

function changeMonth(monthValue, amount) {
  const [year, month] = monthValue.split("-").map(Number);
  return toDateValue(new Date(year, month - 1 + amount, 1)).slice(0, 7);
}

function durationLabel(minutes) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (!hours) return `${remainder}m`;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}

export default function PlannerScreen() {
  const { user } = useAuth();
  const userId = user?.id || user?._id;
  const {
    items: sessions,
    loading,
    error,
    reload,
    save,
    remove,
  } = useRemoteList("/study-sessions", "studySessions", userId);
  const [view, setView] = useState("Week");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedDate, setSelectedDate] = useState(getTodayValue());
  const [calendarMonth, setCalendarMonth] = useState(getTodayValue().slice(0, 7));
  const [sessionForm, setSessionForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [dialog, setDialog] = useState(null);

  const today = getTodayValue();
  const [weekStart, weekEnd] = getWeekRange(selectedDate);
  const visibleSessions = useMemo(() => sessions
    .filter((session) => {
      const date = getDateValue(session.date);
      if (view === "Day" && date !== selectedDate) return false;
      if (view === "Week" && (date < weekStart || date > weekEnd)) return false;
      if (view === "Month" && date.slice(0, 7) !== calendarMonth) return false;
      if (statusFilter === "Planned" && session.status !== "planned") return false;
      if (statusFilter === "Completed" && session.status !== "completed") return false;
      if (statusFilter === "Missed" && session.status !== "missed") return false;
      return true;
    })
    .sort((first, second) =>
      getDateValue(first.date).localeCompare(getDateValue(second.date))
      || first.startTime.localeCompare(second.startTime)
    ), [sessions, view, selectedDate, weekStart, weekEnd, calendarMonth, statusFilter]);

  const todaysSessions = sessions.filter((session) => getDateValue(session.date) === today);
  const weekRange = getWeekRange(today);
  const thisWeekSessions = sessions.filter((session) => {
    const date = getDateValue(session.date);
    return date >= weekRange[0] && date <= weekRange[1];
  });
  const todayMinutes = todaysSessions.reduce((total, session) => total + (session.actualMinutes || 0), 0);
  const weekMinutes = thisWeekSessions.reduce((total, session) => total + (session.actualMinutes || 0), 0);
  const completedCount = sessions.filter((session) => session.status === "completed").length;
  const plannedCount = sessions.filter((session) => session.status === "planned").length;
  const monthDays = getMonthDays(calendarMonth);
  const datesWithSessions = new Set(sessions.map((session) => getDateValue(session.date)));

  function openForm(session) {
    setFormError("");
    setEditingId(session?._id || null);
    setSessionForm(makeSessionForm(session));
  }

  async function saveSession(values) {
    setFormError("");
    if (!values.title.trim() || !values.subject.trim()) {
      setFormError("Add a session title and subject.");
      return;
    }
    if (!values.date || !values.startTime || !values.endTime) {
      setFormError("Choose a date, start time, and end time.");
      return;
    }
    if (values.endTime <= values.startTime) {
      setFormError("End time must be later than start time.");
      return;
    }
    const overlap = sessions.find((session) =>
      session._id !== editingId
      && getDateValue(session.date) === values.date
      && session.startTime < values.endTime
      && session.endTime > values.startTime
    );
    if (overlap) {
      setFormError(`This time overlaps with "${overlap.title}". Choose a different time.`);
      return;
    }

    const reminderMinutes = values.reminder === "None"
      ? null
      : Number.parseInt(values.reminder, 10);
    const sessionValues = {
      ...values,
      title: values.title.trim(),
      subject: values.subject.trim(),
      description: values.description.trim(),
      notes: values.notes.trim(),
      reminderMinutes,
      status: editingId
        ? sessions.find((session) => session._id === editingId)?.status || "planned"
        : "planned",
    };

    setSaving(true);
    try {
      const response = await save(sessionValues, editingId);
      const savedSession = response.studySession;
      setSessionForm(null);
      setEditingId(null);
      try {
        if (Platform.OS === "web" && reminderMinutes) {
          throw new Error("Study reminders are available in the Android and iOS app.");
        }
        await scheduleSessionReminder(savedSession);
      } catch (reminderError) {
        showDialog("Session saved, reminder not set", reminderError.message);
      }
    } catch (requestError) {
      setFormError(getApiErrorMessage(requestError, "Could not save this study session."));
    } finally {
      setSaving(false);
    }
  }

  async function completeSession(session) {
    try {
      await api.patch(`/study-sessions/${session._id}/complete`);
      await reload();
    } catch (requestError) {
      showDialog("Could not complete session", getApiErrorMessage(requestError));
    }
  }

  function confirmDelete(session) {
    setDialog({
      title: "Delete study session?",
      message: `${session.title} on ${formatDateLabel(session.date)} will be removed.`,
      confirmLabel: "Delete",
      onConfirm: async () => {
        try {
          await remove(session._id);
          await cancelSessionReminder(session._id);
        } catch (requestError) {
          showDialog("Could not delete session", getApiErrorMessage(requestError));
        }
      },
    });
  }

  function showDialog(title, message) {
    setDialog({ title, message });
  }

  async function confirmDialogAction() {
    const onConfirm = dialog?.onConfirm;
    setDialog(null);
    if (onConfirm) await onConfirm();
  }

  async function saveFocusMinutes(sessionId, minutes) {
    try {
      await api.patch(`/study-sessions/${sessionId}/focus`, { minutes });
      await reload();
    } catch (requestError) {
      throw new Error(getApiErrorMessage(requestError, "Could not save your study time."));
    }
  }

  function selectDate(date) {
    setSelectedDate(date);
    setCalendarMonth(date.slice(0, 7));
  }

  function shiftSelectedDate(amount) {
    const [year, month, day] = selectedDate.split("-").map(Number);
    const date = new Date(year, month - 1, day + amount);
    selectDate(toDateValue(date));
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <ScreenHeader
          eyebrow="Make time for learning"
          title="Study Planner"
          description="Plan a session, focus for a while, and keep track of your effort."
          action={<View style={styles.addButton}><ActionButton title="+ Plan" onPress={() => openForm()} /></View>}
        />

        <View style={styles.stats}>
          <Stat label="Today focus" value={durationLabel(todayMinutes)} />
          <Stat label="Week focus" value={durationLabel(weekMinutes)} />
          <Stat label="Completed" value={completedCount} />
          <Stat label="Planned" value={plannedCount} />
        </View>
        <FocusTimer userId={userId} sessions={sessions} onSaveMinutes={saveFocusMinutes} />

        <View style={styles.filters}>
          {VIEWS.map((item) => (
            <Chip key={item} label={item} active={view === item} onPress={() => setView(item)} />
          ))}
        </View>

        {view === "Day" || view === "Week" ? (
          <View style={styles.dateNavigator}>
            <Pressable accessibilityRole="button" onPress={() => shiftSelectedDate(view === "Day" ? -1 : -7)}>
              <Text style={styles.arrow}>‹</Text>
            </Pressable>
            <Text style={styles.dateTitle}>{view === "Day" ? formatDateLabel(selectedDate) : `${formatDateLabel(weekStart)} – ${formatDateLabel(weekEnd)}`}</Text>
            <Pressable accessibilityRole="button" onPress={() => shiftSelectedDate(view === "Day" ? 1 : 7)}>
              <Text style={styles.arrow}>›</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => selectDate(today)} style={styles.todayButton}>
              <Text style={styles.todayText}>Today</Text>
            </Pressable>
          </View>
        ) : null}

        {view === "Month" ? (
          <View style={styles.calendar}>
            <View style={styles.monthHeader}>
              <Pressable accessibilityRole="button" onPress={() => setCalendarMonth(changeMonth(calendarMonth, -1))}>
                <Text style={styles.arrow}>‹</Text>
              </Pressable>
              <Text style={styles.monthTitle}>
                {new Intl.DateTimeFormat("en", { month: "long", year: "numeric" })
                  .format(new Date(`${calendarMonth}-01T12:00:00`))}
              </Text>
              <Pressable accessibilityRole="button" onPress={() => setCalendarMonth(changeMonth(calendarMonth, 1))}>
                <Text style={styles.arrow}>›</Text>
              </Pressable>
            </View>
            <View style={styles.calendarGrid}>
              {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
                <Text key={`${day}-${index}`} style={styles.weekday}>{day}</Text>
              ))}
              {monthDays.map((date, index) => date ? (
                <Pressable
                  key={date}
                  accessibilityRole="button"
                  accessibilityLabel={`${formatDateLabel(date)}${datesWithSessions.has(date) ? ", has sessions" : ""}`}
                  accessibilityState={{ selected: selectedDate === date }}
                  onPress={() => selectDate(date)}
                  style={[
                    styles.calendarDay,
                    date === today && styles.currentDay,
                    selectedDate === date && styles.selectedDay,
                  ]}
                >
                  <Text style={[
                    styles.dayText,
                    selectedDate === date && styles.selectedDayText,
                  ]}>{Number(date.slice(-2))}</Text>
                  {datesWithSessions.has(date) ? <View style={styles.sessionDot} /> : null}
                </Pressable>
              ) : <View key={`empty-${index}`} style={styles.calendarDay} />)}
            </View>
            <Text style={styles.selectedDateText}>Selected: {formatDateLabel(selectedDate)}</Text>
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>{view === "Month" ? "Sessions this month" : "Your sessions"}</Text>
        <View style={styles.filters}>
          {STATUS_FILTERS.map((item) => (
            <Chip key={item} label={item} active={statusFilter === item} onPress={() => setStatusFilter(item)} />
          ))}
        </View>
        <ErrorPanel message={error} onRetry={reload} />

        {loading && sessions.length === 0 ? (
          <LoadingState label="Loading your study sessions..." />
        ) : visibleSessions.length === 0 ? (
          <EmptyState
            title="No sessions planned"
            description={view === "Day" ? "Nothing planned for this day. Choose another date or add a session." : "Plan your first focused study session."}
          />
        ) : (
          <View style={styles.list}>
            {visibleSessions.map((session) => (
              <SessionCard
                key={session._id}
                session={session}
                onEdit={() => openForm(session)}
                onDelete={() => confirmDelete(session)}
                onComplete={() => completeSession(session)}
              />
            ))}
          </View>
        )}
      </ScrollView>

      {sessionForm ? (
        <RecordFormModal
          key={editingId || "new-session"}
          title={editingId ? "Edit study session" : "Plan a study session"}
          initialValues={sessionForm}
          fields={[
            { key: "title", label: "Session title", placeholder: "e.g. Review cell structure", maxLength: 120 },
            { key: "subject", label: "Subject", placeholder: "e.g. Biology", maxLength: 100 },
            { key: "description", label: "Description", placeholder: "What do you want to cover?", multiline: true, maxLength: 1000 },
            { key: "date", label: "Study date", type: "date", minimumDate: new Date() },
            { key: "startTime", label: "Start time", type: "time" },
            { key: "endTime", label: "End time", type: "time" },
            { key: "category", label: "Subject category", type: "choice", options: ["Study", "Science", "Technology", "Arts", "Other"] },
            { key: "priority", label: "Priority", type: "choice", options: PRIORITIES },
            { key: "sessionType", label: "Session type", type: "choice", options: SESSION_TYPES },
            { key: "reminder", label: "Reminder", type: "choice", options: REMINDER_OPTIONS },
            { key: "notes", label: "Session notes", placeholder: "Topics or goals for this session", multiline: true, maxLength: 1000 },
          ]}
          onClose={() => setSessionForm(null)}
          onSave={saveSession}
          saving={saving}
          error={formError}
        />
      ) : null}
      <Modal
        visible={Boolean(dialog)}
        transparent
        animationType="fade"
        onRequestClose={() => setDialog(null)}
      >
        <View style={styles.dialogBackdrop}>
          <Pressable
            accessibilityLabel="Close message"
            onPress={() => setDialog(null)}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.dialogCard}>
            <Text style={styles.dialogTitle}>{dialog?.title}</Text>
            <Text style={styles.dialogMessage}>{dialog?.message}</Text>
            <View style={styles.dialogActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setDialog(null)}
                style={styles.dialogCancel}
              >
                <Text style={styles.dialogCancelText}>{dialog?.confirmLabel ? "Cancel" : "Close"}</Text>
              </Pressable>
              {dialog?.confirmLabel ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={confirmDialogAction}
                  style={styles.dialogConfirm}
                >
                  <Text style={styles.dialogConfirmText}>{dialog.confirmLabel}</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function Stat({ label, value }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Chip({ label, active, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.chip, active && styles.activeChip]}
    >
      <Text style={[styles.chipText, active && styles.activeChipText]}>{label}</Text>
    </Pressable>
  );
}

function SessionCard({ session, onEdit, onDelete, onComplete }) {
  return (
    <View style={styles.sessionCard}>
      <View style={styles.dateBadge}>
        <Text style={styles.dateMonth}>{formatDateLabel(session.date).split(" ")[0]}</Text>
        <Text style={styles.dateDay}>{getDateValue(session.date).slice(-2)}</Text>
      </View>
      <View style={styles.sessionBody}>
        <View style={styles.sessionHeading}>
          <Text style={styles.sessionTitle}>{session.title}</Text>
          <Text style={[styles.status, session.status === "completed" && styles.completedStatus]}>
            {session.status || "planned"}
          </Text>
        </View>
        <Text style={styles.subject}>{session.subject} · {session.sessionType || "Revision"}</Text>
        <Text style={styles.time}>{session.startTime} – {session.endTime}</Text>
        {session.description ? <Text style={styles.notes} numberOfLines={2}>{session.description}</Text> : null}
        {session.actualMinutes ? <Text style={styles.studyTime}>{durationLabel(session.actualMinutes)} focused</Text> : null}
        <View style={styles.cardActions}>
          {session.status !== "completed" ? (
            <Pressable accessibilityRole="button" onPress={onComplete} hitSlop={8}>
              <Text style={styles.completeText}>Complete</Text>
            </Pressable>
          ) : null}
          <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${session.title} session`} onPress={onEdit} hitSlop={8}>
            <Text style={styles.editText}>Edit</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${session.title} session`} onPress={onDelete} hitSlop={8}>
            <Text style={styles.deleteText}>Delete</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28 },
  addButton: { width: 82 },
  stats: { flexDirection: "row", gap: 7, marginBottom: 13 },
  stat: { flex: 1, minHeight: 58, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.surface, justifyContent: "center", alignItems: "center", paddingVertical: 8 },
  statValue: { color: colors.primaryDark, fontSize: 13, fontWeight: "800" },
  statLabel: { color: colors.muted, fontSize: 9, marginTop: 3 },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginBottom: 12 },
  chip: { borderWidth: 1, borderColor: colors.border, borderRadius: 99, backgroundColor: colors.surface, paddingVertical: 7, paddingHorizontal: 12 },
  activeChip: { borderColor: colors.primary, backgroundColor: "#eeedff" },
  chipText: { color: colors.muted, fontSize: 10, fontWeight: "600" },
  activeChipText: { color: colors.primaryDark },
  dateNavigator: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  arrow: { color: colors.primary, fontSize: 27, paddingHorizontal: 6 },
  dateTitle: { flex: 1, color: colors.text, textAlign: "center", fontSize: 12, fontWeight: "700" },
  todayButton: { backgroundColor: "#eeedff", borderRadius: 9, paddingVertical: 7, paddingHorizontal: 10 },
  todayText: { color: colors.primary, fontSize: 10, fontWeight: "800" },
  calendar: { borderWidth: 1, borderColor: colors.border, borderRadius: 15, backgroundColor: colors.surface, padding: 12, marginBottom: 18 },
  monthHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  monthTitle: { color: colors.text, fontSize: 14, fontWeight: "800" },
  calendarGrid: { flexDirection: "row", flexWrap: "wrap" },
  weekday: { width: "14.285%", textAlign: "center", color: colors.muted, fontSize: 10, fontWeight: "700", paddingVertical: 8 },
  calendarDay: { width: "14.285%", height: 39, alignItems: "center", justifyContent: "center", borderRadius: 10 },
  currentDay: { borderWidth: 1, borderColor: colors.primary },
  selectedDay: { backgroundColor: colors.primary },
  dayText: { color: colors.text, fontSize: 11 },
  selectedDayText: { color: "#fff", fontWeight: "800" },
  sessionDot: { position: "absolute", bottom: 4, width: 4, height: 4, borderRadius: 3, backgroundColor: colors.secondary },
  selectedDateText: { color: colors.muted, fontSize: 10, marginTop: 7 },
  sectionTitle: { color: colors.text, fontSize: 14, fontWeight: "800", marginTop: 4, marginBottom: 9 },
  list: { gap: 9 },
  sessionCard: { flexDirection: "row", alignItems: "flex-start", gap: 10, borderWidth: 1, borderColor: colors.border, borderRadius: 15, backgroundColor: colors.surface, padding: 12, marginBottom: 9 },
  dateBadge: { width: 42, minHeight: 48, borderRadius: 11, backgroundColor: "#f0efff", alignItems: "center", justifyContent: "center" },
  dateMonth: { color: colors.primary, fontSize: 9, fontWeight: "700", textTransform: "uppercase" },
  dateDay: { color: colors.primaryDark, fontSize: 16, fontWeight: "800", marginTop: 1 },
  sessionBody: { flex: 1 },
  sessionHeading: { flexDirection: "row", alignItems: "center", gap: 5 },
  sessionTitle: { flex: 1, color: colors.text, fontSize: 12, fontWeight: "800" },
  status: { color: colors.muted, fontSize: 8, textTransform: "uppercase" },
  completedStatus: { color: colors.success },
  subject: { color: colors.primaryDark, fontSize: 10, fontWeight: "700", marginTop: 4 },
  time: { color: colors.primary, fontSize: 10, fontWeight: "600", marginTop: 4 },
  notes: { color: colors.muted, fontSize: 10, lineHeight: 15, marginTop: 4 },
  studyTime: { color: colors.success, fontSize: 9, fontWeight: "700", marginTop: 4 },
  cardActions: { flexDirection: "row", gap: 15, justifyContent: "flex-end", marginTop: 9 },
  completeText: { color: colors.success, fontSize: 10, fontWeight: "700" },
  editText: { color: colors.primary, fontSize: 10, fontWeight: "700" },
  deleteText: { color: colors.danger, fontSize: 10, fontWeight: "600" },
  dialogBackdrop: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, backgroundColor: "rgba(25, 27, 55, 0.42)" },
  dialogCard: { width: "100%", maxWidth: 380, borderRadius: 18, backgroundColor: colors.surface, padding: 20 },
  dialogTitle: { color: colors.text, fontSize: 16, fontWeight: "800" },
  dialogMessage: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 9 },
  dialogActions: { flexDirection: "row", justifyContent: "flex-end", gap: 9, marginTop: 20 },
  dialogCancel: { minHeight: 38, justifyContent: "center", borderRadius: 10, backgroundColor: "#f0eff7", paddingHorizontal: 15 },
  dialogCancelText: { color: colors.muted, fontSize: 11, fontWeight: "700" },
  dialogConfirm: { minHeight: 38, justifyContent: "center", borderRadius: 10, backgroundColor: colors.danger, paddingHorizontal: 15 },
  dialogConfirmText: { color: "#fff", fontSize: 11, fontWeight: "700" },
});
