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
import colors, { radius, spacing } from "../constants/theme";

const CATEGORIES = [
  { key: "all", label: "All" },
  { key: "social", label: "Groups & Friends" },
  { key: "challenge", label: "Challenges" },
  { key: "assignment", label: "Assignments" },
  { key: "exam", label: "Exams" },
];

const SEED_NOTIFICATIONS = [
  {
    _id: "notif_1",
    title: "New Group Message in CS Algorithms",
    description: "Alex Rivera: Tonight we are solving DP on Trees at 7 PM.",
    category: "social",
    isRead: false,
    createdAt: new Date().toISOString(), // Today
    route: "/community/group-details",
  },
  {
    _id: "notif_2",
    title: "Upcoming Study Session in 30 mins",
    description: "Calculus & Linear Algebra: Multivariable mock exam starts at 6:30 PM.",
    category: "social",
    isRead: false,
    createdAt: new Date(Date.now() - 3600 * 1000 * 2).toISOString(), // Today
    route: "/community/group-details",
  },
  {
    _id: "notif_3",
    title: "New Friend Request",
    description: "Aarav Patel (@aarav_prep) sent you a study friend request.",
    category: "social",
    isRead: false,
    createdAt: new Date(Date.now() - 3600 * 1000 * 26).toISOString(), // Yesterday
    route: "/community/friends",
  },
  {
    _id: "notif_4",
    title: "7-Day Consistency Challenge Reminder",
    description: "You're on Day 4! Complete your 45-minute focus session today to protect your streak.",
    category: "challenge",
    isRead: true,
    createdAt: new Date(Date.now() - 3600 * 1000 * 28).toISOString(), // Yesterday
    route: "/community/challenge-progress",
  },
  {
    _id: "notif_5",
    title: "Weekly Leaderboard Updated",
    description: "You ranked #4 among friends with 19.5 study hours! 2 hours away from the podium.",
    category: "social",
    isRead: true,
    createdAt: new Date(Date.now() - 3600 * 1000 * 72).toISOString(), // Earlier
    route: "/community/leaderboard",
  },
];

export default function NotificationCenterScreen() {
  const router = useRouter();
  const { horizontalPadding, centeredContainer, scale } = useResponsive();
  const {
    notifications: liveNotifs,
    unreadCount,
    loading,
    refreshNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAllNotifications,
  } = useNotifications();

  const [category, setCategory] = useState("all");
  const [localItems, setLocalItems] = useState(SEED_NOTIFICATIONS);

  // Combine live and seed notifications
  const allNotifications = useMemo(() => {
    if (liveNotifs && liveNotifs.length > 0) {
      return liveNotifs;
    }
    return localItems;
  }, [liveNotifs, localItems]);

  const filtered = useMemo(() => {
    if (category === "all") return allNotifications;
    return allNotifications.filter((item) => item.category === category);
  }, [allNotifications, category]);

  // Group into Today, Yesterday, Earlier
  const groupedSections = useMemo(() => {
    const today = [];
    const yesterday = [];
    const earlier = [];

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfYesterday = startOfToday - 86400000;

    filtered.forEach((item) => {
      const time = new Date(item.createdAt || item.scheduledFor || Date.now()).getTime();
      if (time >= startOfToday) {
        today.push(item);
      } else if (time >= startOfYesterday) {
        yesterday.push(item);
      } else {
        earlier.push(item);
      }
    });

    const sections = [];
    if (today.length) sections.push({ title: "Today", data: today });
    if (yesterday.length) sections.push({ title: "Yesterday", data: yesterday });
    if (earlier.length) sections.push({ title: "Earlier", data: earlier });

    return sections;
  }, [filtered]);

  const handleOpen = (item) => {
    if (!item.isRead) {
      if (liveNotifs.length > 0) {
        markAsRead(item._id);
      } else {
        setLocalItems((prev) =>
          prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n))
        );
      }
    }

    if (item.route) {
      router.push(item.route);
    } else if (item.category === "exam" || item.relatedType === "studySession") {
      router.push("/planner");
    } else {
      router.push("/tasks");
    }
  };

  const handleMarkAllRead = () => {
    if (liveNotifs.length > 0) {
      markAllAsRead();
    } else {
      setLocalItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    }
  };

  const handleClearAll = () => {
    if (liveNotifs.length > 0) {
      clearAllNotifications();
    } else {
      setLocalItems([]);
    }
  };

  const handleDelete = (id) => {
    if (liveNotifs.length > 0) {
      deleteNotification(id);
    } else {
      setLocalItems((prev) => prev.filter((n) => n._id !== id));
    }
  };

  function getCategoryStyle(cat) {
    if (cat === "social") return { icon: "users", bg: "#eeedff", tint: colors.primary };
    if (cat === "challenge") return { icon: "medal", bg: "#fef3c7", tint: colors.warning };
    if (cat === "exam") return { icon: "graduation-cap", bg: "#eef4ff", tint: colors.secondary };
    if (cat === "overdue") return { icon: "exclamation-triangle", bg: "#fff1f3", tint: colors.danger };
    return { icon: "book", bg: "#e8f7f1", tint: colors.success };
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={[styles.container, { paddingHorizontal: horizontalPadding }, centeredContainer]}>
        <ScreenHeader
          eyebrow={unreadCount > 0 ? `${unreadCount} Unread` : "Notifications"}
          title="Notification Center"
          description="Group alerts, session reminders, challenges & leaderboard updates."
          showBack
          action={
            <View style={styles.headerActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/notification-settings")}
                style={styles.iconBtn}
              >
                <FontAwesome5 name="cog" size={14} color={colors.primary} />
              </Pressable>
            </View>
          }
        />

        {/* Filter Categories */}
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
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Mark All / Clear Bar */}
        {filtered.length > 0 ? (
          <View style={styles.bulkBar}>
            <Pressable onPress={handleMarkAllRead}>
              <Text style={styles.bulkAction}>Mark all as read</Text>
            </Pressable>
            <Pressable onPress={handleClearAll}>
              <Text style={[styles.bulkAction, styles.dangerAction]}>Clear all</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Grouped Notifications List */}
        {filtered.length === 0 ? (
          <EmptyState
            title="No notifications here"
            description="You're all caught up! New group alerts, challenges, and reminders will appear here."
          />
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
            {groupedSections.map((sec) => (
              <View key={sec.title} style={styles.sectionWrap}>
                <Text style={styles.sectionHeaderTitle}>{sec.title.toUpperCase()}</Text>
                {sec.data.map((item) => {
                  const styleMeta = getCategoryStyle(item.category);
                  const dateLabel = new Date(item.createdAt || item.scheduledFor).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  });

                  return (
                    <Pressable
                      key={item._id}
                      onPress={() => handleOpen(item)}
                      style={[styles.card, !item.isRead && styles.unreadCard]}
                    >
                      <View style={[styles.iconCircle, { backgroundColor: styleMeta.bg }]}>
                        <FontAwesome5 name={styleMeta.icon} size={15} color={styleMeta.tint} />
                      </View>

                      <View style={styles.cardBody}>
                        <View style={styles.cardTop}>
                          <Text style={styles.cardTitle} numberOfLines={1}>
                            {item.title}
                          </Text>
                          {!item.isRead ? <View style={styles.unreadDot} /> : null}
                        </View>
                        <Text style={styles.cardDesc} numberOfLines={2}>
                          {item.description}
                        </Text>

                        <View style={styles.cardFooter}>
                          <Text style={styles.cardMeta}>
                            {item.category?.toUpperCase()} • {dateLabel}
                          </Text>

                          <Pressable onPress={() => handleDelete(item._id)} hitSlop={8}>
                            <FontAwesome5 name="trash-alt" size={12} color={colors.muted} />
                          </Pressable>
                        </View>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ))}
            <View style={{ height: 40 }} />
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, paddingTop: 14 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconBtn: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    padding: 9,
  },
  tabsRow: { gap: 8, paddingBottom: 10, maxHeight: 44 },
  tabChip: {
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 6,
    justifyContent: "center",
  },
  tabChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabText: { color: colors.text, fontSize: 12, fontWeight: "700" },
  tabTextActive: { color: "#ffffff" },
  bulkBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    marginBottom: 6,
  },
  bulkAction: { color: colors.primary, fontSize: 12, fontWeight: "700" },
  dangerAction: { color: colors.danger },
  sectionWrap: { marginBottom: spacing.md },
  sectionHeaderTitle: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.muted,
    letterSpacing: 1.2,
    marginBottom: 8,
    marginTop: 4,
  },
  card: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  unreadCard: {
    borderColor: colors.primary,
    backgroundColor: "#faf9ff",
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: { flex: 1 },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  cardTitle: { fontSize: 14, fontWeight: "800", color: colors.text, flex: 1 },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    marginLeft: 6,
  },
  cardDesc: { fontSize: 12, color: colors.muted, lineHeight: 17, marginBottom: 8 },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardMeta: { fontSize: 10, color: colors.muted, fontWeight: "600" },
});
