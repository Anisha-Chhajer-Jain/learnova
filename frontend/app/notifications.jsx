import React, { useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { FontAwesome5 } from "@expo/vector-icons";
import api from "../services/api";
import useResponsive from "../hooks/useResponsive";
import { useNotifications } from "../context/NotificationContext";
import { EmptyState, LoadingState } from "../components/FeedbackPanel";
import ScreenHeader from "../components/ScreenHeader";
import colors from "../constants/theme";

const CATEGORIES = [
  { key: "all", label: "All" },
  { key: "assignment", label: "Assignments" },
  { key: "exam", label: "Exams" },
  { key: "overdue", label: "Overdue" },
  { key: "completed", label: "Completed" },
];

export default function NotificationCenterScreen() {
  const router = useRouter();
  const { horizontalPadding, centeredContainer } = useResponsive();
  const {
    notifications,
    unreadCount,
    loading,
    refreshNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAllNotifications,
  } = useNotifications();

  const [category, setCategory] = useState("all");
  const [completingId, setCompletingId] = useState(null);

  const filtered = useMemo(() => {
    if (category === "all") return notifications;
    return notifications.filter((item) => item.category === category);
  }, [notifications, category]);

  async function handleOpenNotification(item) {
    if (!item.isRead) {
      markAsRead(item._id);
    }
    if (item.relatedType === "studySession" || item.category === "exam") {
      router.push("/planner");
    } else {
      router.push("/tasks");
    }
  }

  async function handleCompleteOverdue(item) {
    if (!item.relatedId) return;
    setCompletingId(item._id);
    try {
      await api.put(`/tasks/${item.relatedId}`, { status: "completed", completed: true });
      await markAsRead(item._id);
      await refreshNotifications();
    } catch {
      // Ignore error
    } finally {
      setCompletingId(null);
    }
  }

  function getCategoryStyle(cat) {
    if (cat === "exam") return { icon: "graduation-cap", bg: "#eef4ff", tint: colors.secondary };
    if (cat === "overdue") return { icon: "exclamation-triangle", bg: "#fff1f3", tint: colors.danger };
    if (cat === "completed") return { icon: "check-circle", bg: "#e8f7f1", tint: colors.success };
    return { icon: "book", bg: "#eeedff", tint: colors.primary };
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={[styles.container, { paddingHorizontal: horizontalPadding }, centeredContainer]}>
        <ScreenHeader
          eyebrow={unreadCount > 0 ? `${unreadCount} Unread` : "All Caught Up"}
          title="Notifications"
          description="Assignment deadlines, exam schedules, and preparation reminders."
          action={
            <View style={styles.headerActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/notification-settings")}
                style={styles.iconBtn}
              >
                <FontAwesome5 name="cog" size={14} color={colors.primary} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.back()}
                style={styles.backBtn}
              >
                <Text style={styles.backBtnText}>Back</Text>
              </Pressable>
            </View>
          }
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
        >
          {CATEGORIES.map((tab) => {
            const active = category === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setCategory(tab.key)}
                style={[styles.tabChip, active && styles.tabChipActive]}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{tab.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {notifications.length > 0 ? (
          <View style={styles.bulkBar}>
            <Pressable onPress={markAllAsRead}>
              <Text style={styles.bulkAction}>Mark all read</Text>
            </Pressable>
            <Pressable onPress={clearAllNotifications}>
              <Text style={[styles.bulkAction, styles.dangerAction]}>Clear all</Text>
            </Pressable>
          </View>
        ) : null}

        {loading && notifications.length === 0 ? (
          <LoadingState label="Loading notifications..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No notifications here"
            description="Reminders for your assignments and upcoming exams will appear here."
          />
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item) => item._id || item.dedupeKey}
            contentContainerStyle={styles.list}
            refreshing={loading}
            onRefresh={refreshNotifications}
            renderItem={({ item }) => {
              const styleMeta = getCategoryStyle(item.category);
              const dateLabel = new Date(item.scheduledFor || item.createdAt).toLocaleString([], {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              });

              return (
                <Pressable
                  onPress={() => handleOpenNotification(item)}
                  style={[styles.card, !item.isRead && styles.unreadCard]}
                >
                  <View style={[styles.iconCircle, { backgroundColor: styleMeta.bg }]}>
                    <FontAwesome5 name={styleMeta.icon} size={15} color={styleMeta.tint} />
                  </View>

                  <View style={styles.cardBody}>
                    <View style={styles.cardTop}>
                      <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
                      {!item.isRead ? <View style={styles.unreadDot} /> : null}
                    </View>
                    <Text style={styles.cardDesc} numberOfLines={3}>{item.description}</Text>

                    <View style={styles.cardFooter}>
                      <Text style={styles.cardMeta}>
                        {item.category.toUpperCase()} • {dateLabel}
                      </Text>

                      <View style={styles.cardActions}>
                        {item.category === "overdue" && item.relatedId ? (
                          <Pressable
                            onPress={() => handleCompleteOverdue(item)}
                            disabled={completingId === item._id}
                            style={styles.completePill}
                          >
                            <Text style={styles.completePillText}>
                              {completingId === item._id ? "Saving..." : "Mark Done"}
                            </Text>
                          </Pressable>
                        ) : null}
                        <Pressable onPress={() => deleteNotification(item._id)} hitSlop={8}>
                          <FontAwesome5 name="trash" size={12} color={colors.muted} />
                        </Pressable>
                      </View>
                    </View>
                  </View>
                </Pressable>
              );
            }}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 14 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconBtn: {
    backgroundColor: "#eeedff",
    borderRadius: 10,
    padding: 9,
  },
  backBtn: {
    backgroundColor: "#eeedff",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  backBtnText: { color: colors.primaryDark, fontSize: 12, fontWeight: "800" },
  tabsRow: { gap: 8, paddingBottom: 12, maxHeight: 46 },
  tabChip: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 7,
    justifyContent: "center",
  },
  tabChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabText: { color: colors.text, fontSize: 12, fontWeight: "700" },
  tabTextActive: { color: "#ffffff" },
  bulkBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  bulkAction: { color: colors.primary, fontSize: 12, fontWeight: "700" },
  dangerAction: { color: colors.danger },
  list: { paddingBottom: 28, gap: 10 },
  card: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 12,
  },
  unreadCard: {
    borderColor: colors.primary,
    backgroundColor: "#faf9ff",
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: { flex: 1 },
  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  cardTitle: { flex: 1, color: colors.text, fontSize: 14, fontWeight: "800" },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  cardDesc: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 4 },
  cardFooter: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 10,
  },
  cardMeta: { color: colors.muted, fontSize: 10, fontWeight: "700" },
  cardActions: { flexDirection: "row", alignItems: "center", gap: 12 },
  completePill: {
    backgroundColor: "#e8f7f1",
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  completePillText: { color: colors.success, fontSize: 11, fontWeight: "800" },
});
