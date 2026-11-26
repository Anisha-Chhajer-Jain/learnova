import React, { useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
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

const STATUSES = ["pending", "in_progress", "completed"];
const PRIORITIES = ["Low", "Medium", "High"];
const FILTERS = ["All", "Open", "Completed"];

const emptyTask = {
  title: "",
  subject: "",
  description: "",
  priority: "Medium",
  dueDate: getTodayValue(),
  dueTime: "23:59",
  status: "pending",
};

export default function TasksScreen() {
  const { user } = useAuth();
  const { horizontalPadding, centeredContainer, columns } = useResponsive();
  const {
    notifyNewAssignment,
    rescheduleTaskReminders,
    cancelTaskReminders,
    syncOverdueTasks,
  } = useNotifications();
  const {
    items: tasks,
    loading,
    error,
    reload,
    save,
    remove,
    update,
  } = useRemoteList("/tasks", "tasks", user?.id || user?._id);
  const [filter, setFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [taskForm, setTaskForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [dialog, setDialog] = useState(null);

  const today = getTodayValue();
  const visibleTasks = useMemo(() => tasks
    .filter((task) => {
      if (filter === "Open" && task.status === "completed") return false;
      if (filter === "Completed" && task.status !== "completed") return false;
      if (priorityFilter !== "All" && task.priority !== priorityFilter) return false;
      return true;
    })
    .sort((a, b) => getDateValue(a.dueDate).localeCompare(getDateValue(b.dueDate))), [
    tasks,
    filter,
    priorityFilter,
  ]);
  const overdueCount = tasks.filter((task) =>
    task.status !== "completed" && getDateValue(task.dueDate) < today,
  ).length;

  useEffect(() => {
    if (tasks.length > 0) {
      syncOverdueTasks(tasks);
    }
  }, [tasks, syncOverdueTasks]);

  function openForm(task) {
    setFormError("");
    setEditingId(task?._id ?? null);
    setTaskForm(task ? {
      title: task.title,
      subject: task.subject || "",
      description: task.description || "",
      priority: task.priority || "Medium",
      dueDate: getDateValue(task.dueDate),
      dueTime: task.dueTime || "23:59",
      status: task.status || "pending",
    } : { ...emptyTask, dueDate: getTodayValue() });
  }

  async function saveTask(values) {
    setSaving(true);
    setFormError("");
    try {
      const response = await save(values, editingId);
      const savedTask = response?.task;
      if (savedTask) {
        if (editingId) {
          await rescheduleTaskReminders(savedTask);
        } else {
          await notifyNewAssignment(savedTask);
        }
      }
      setTaskForm(null);
      setEditingId(null);
    } catch (requestError) {
      setFormError(getApiErrorMessage(requestError, "Could not save this assignment."));
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(task) {
    setDialog({
      title: "Delete assignment?",
      message: `“${task.title}” will be removed.`,
      confirmLabel: "Delete",
      onConfirm: async () => {
        setDialog(null);
        try {
          await remove(task._id);
          await cancelTaskReminders(task._id);
        } catch (requestError) {
          setDialog({ title: "Could not delete assignment", message: getApiErrorMessage(requestError) });
        }
      },
    });
  }

  async function toggleTask(task) {
    setUpdatingId(task._id);
    try {
      const nextStatus = task.status === "completed" ? "pending" : "completed";
      const response = await update(task._id, { status: nextStatus, completed: nextStatus === "completed" });
      if (response?.task) {
        await rescheduleTaskReminders(response.task);
      }
    } catch (requestError) {
      setDialog({ title: "Could not update assignment", message: getApiErrorMessage(requestError) });
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={[styles.container, { paddingHorizontal: horizontalPadding }, centeredContainer]}>
        <ScreenHeader
          eyebrow="Keep moving forward"
          title="Assignments"
          description="Small steps add up. Keep every deadline in sight."
          action={<View style={styles.addButton}><ActionButton title="+ Add" onPress={() => openForm()} /></View>}
        />
        <View style={styles.summary}>
          <Text style={styles.summaryValue}>{tasks.filter((task) => task.status !== "completed").length}</Text>
          <Text style={styles.summaryLabel}>open</Text>
          <View style={styles.summaryDivider} />
          <Text style={[styles.summaryValue, overdueCount > 0 && styles.overdueText]}>{overdueCount}</Text>
          <Text style={styles.summaryLabel}>overdue</Text>
          <View style={styles.summaryDivider} />
          <Text style={styles.summaryValue}>{tasks.filter((task) => task.status === "completed").length}</Text>
          <Text style={styles.summaryLabel}>done</Text>
        </View>

        <View style={styles.filters}>
          {FILTERS.map((item) => (
            <FilterChip
              key={item}
              label={item}
              active={filter === item}
              onPress={() => setFilter(item)}
            />
          ))}
        </View>
        <View style={[styles.filters, styles.priorityFilters]}>
          {["All", ...PRIORITIES].map((item) => (
            <FilterChip
              key={item}
              compact
              label={item === "All" ? "All priorities" : item}
              active={priorityFilter === item}
              onPress={() => setPriorityFilter(item)}
            />
          ))}
        </View>

        {error ? <ErrorPanel message={error} onRetry={reload} /> : null}

        {loading && tasks.length === 0 ? (
          <LoadingState label="Loading assignments..." />
        ) : visibleTasks.length === 0 ? (
          <EmptyState
            title={filter === "All" && priorityFilter === "All" ? "No assignments yet" : "No assignments match"}
            description={filter === "All" && priorityFilter === "All"
              ? "Add your first assignment using the button above."
              : "Try switching the filter to see other assignments."}
          />
        ) : (
          <FlatList
            key={`tasks-cols-${columns}`}
            data={visibleTasks}
            numColumns={columns}
            columnWrapperStyle={columns > 1 ? { gap: 12 } : undefined}
            keyExtractor={(task) => task._id || String(task.id)}
            contentContainerStyle={styles.list}
            refreshing={loading}
            onRefresh={reload}
            renderItem={({ item }) => (
              <View style={columns > 1 ? { flex: 1 } : undefined}>
                <TaskCard
                  task={item}
                  today={today}
                  updating={updatingId === item._id}
                  onToggle={() => toggleTask(item)}
                  onEdit={() => openForm(item)}
                  onDelete={() => confirmDelete(item)}
                />
              </View>
            )}
          />
        )}
      </View>

      {taskForm ? (
        <RecordFormModal
          key={editingId || "new-task"}
          title={editingId ? "Edit assignment" : "New assignment"}
          initialValues={taskForm}
          fields={[
            { key: "title", label: "Title", placeholder: "e.g. Chapter 4 questions", maxLength: 140 },
            { key: "subject", label: "Subject", placeholder: "e.g. Mathematics", maxLength: 100 },
            { key: "description", label: "Notes", placeholder: "Add helpful context...", multiline: true, maxLength: 600 },
            { key: "dueDate", label: "Due date", placeholder: "YYYY-MM-DD" },
            { key: "dueTime", label: "Due time", placeholder: "HH:MM (e.g. 23:59)" },
            { key: "priority", label: "Priority", type: "choice", options: PRIORITIES },
            { key: "status", label: "Status", type: "choice", options: STATUSES },
          ]}
          onClose={() => setTaskForm(null)}
          onSave={saveTask}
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

function FilterChip({ label, active, onPress, compact = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.chip, compact && styles.compactChip, active && styles.activeChip]}
    >
      <Text style={[styles.chipText, active && styles.activeChipText]}>{label}</Text>
    </Pressable>
  );
}

function TaskCard({ task, today, updating, onToggle, onEdit, onDelete }) {
  const dueDate = getDateValue(task.dueDate);
  const isOverdue = task.status !== "completed" && dueDate < today;
  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: task.status === "completed", busy: updating }}
          accessibilityLabel={`${task.status === "completed" ? "Reopen" : "Complete"} ${task.title}`}
          disabled={updating}
          onPress={onToggle}
          style={[styles.check, task.status === "completed" && styles.checked]}
        >
          <Text style={styles.checkmark}>{task.status === "completed" ? "✓" : ""}</Text>
        </Pressable>
        <View style={styles.cardCopy}>
          <Text style={[styles.taskTitle, task.status === "completed" && styles.completedTitle]}>{task.title}</Text>
          {task.description ? <Text style={styles.description} numberOfLines={2}>{task.description}</Text> : null}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${task.title}`} onPress={onEdit} hitSlop={8}>
          <Text style={styles.editText}>Edit</Text>
        </Pressable>
      </View>
      <View style={styles.cardBottom}>
        <Text style={[styles.dueDate, isOverdue && styles.overdueText]}>
          {isOverdue ? "Overdue · " : "Due · "}{formatDateLabel(task.dueDate)}
        </Text>
        <Text style={[styles.priority, task.priority === "High" && styles.highPriority]}>{task.priority || "Medium"}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${task.title}`} onPress={onDelete} hitSlop={8}>
          <Text style={styles.deleteText}>Delete</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background || "#f8f9fc" },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 16 },
  addButton: { width: 82 },
  summary: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 7, backgroundColor: colors.surface || "#fff", borderRadius: 16, padding: 14, marginBottom: 18 },
  summaryValue: { color: colors.text || "#1a1a2e", fontSize: 17, fontWeight: "800" },
  summaryLabel: { color: colors.muted || "#666", fontSize: 11 },
  summaryDivider: { width: 1, height: 23, backgroundColor: colors.border || "#e0e0e0", marginHorizontal: 5 },
  overdueText: { color: colors.danger || "#d9383a" },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginBottom: 10 },
  priorityFilters: { marginBottom: 16 },
  chip: { borderWidth: 1, borderColor: colors.border || "#e0e0e0", borderRadius: 99, backgroundColor: colors.surface || "#fff", paddingVertical: 8, paddingHorizontal: 13 },
  compactChip: { paddingVertical: 6, paddingHorizontal: 10 },
  activeChip: { backgroundColor: "#eeedff", borderColor: colors.primary || "#4f46e5" },
  chipText: { color: colors.muted || "#666", fontSize: 12, fontWeight: "600" },
  activeChipText: { color: colors.primaryDark || "#2d2580" },
  list: { paddingBottom: 96, gap: 11 },
  card: { borderRadius: 17, backgroundColor: colors.surface || "#fff", borderWidth: 1, borderColor: colors.border || "#e0e0e0", padding: 15 },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: 11 },
  check: { width: 23, height: 23, borderRadius: 8, borderWidth: 1.5, borderColor: "#cfd1e1", alignItems: "center", justifyContent: "center", marginTop: 1 },
  checked: { borderColor: colors.success || "#10b981", backgroundColor: colors.success || "#10b981" },
  checkmark: { color: "#fff", fontSize: 14, fontWeight: "800" },
  cardCopy: { flex: 1, minWidth: 0 },
  taskTitle: { color: colors.text || "#1a1a2e", fontSize: 14, fontWeight: "700" },
  completedTitle: { color: colors.muted || "#666", textDecorationLine: "line-through" },
  description: { color: colors.muted || "#666", fontSize: 12, lineHeight: 18, marginTop: 5 },
  editText: { color: colors.primary || "#4f46e5", fontSize: 12, fontWeight: "700" },
  cardBottom: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 10, borderTopWidth: 1, borderTopColor: "#f0f0f5", marginTop: 13, paddingTop: 11 },
  dueDate: { flex: 1, color: colors.muted || "#666", fontSize: 11 },
  priority: { color: colors.muted || "#666", backgroundColor: "#f2f3f8", borderRadius: 7, paddingVertical: 4, paddingHorizontal: 7, fontSize: 10, fontWeight: "700" },
  highPriority: { color: "#b34637", backgroundColor: "#fff0eb" },
  deleteText: { color: colors.danger || "#d9383a", fontSize: 11, fontWeight: "600" },
});
