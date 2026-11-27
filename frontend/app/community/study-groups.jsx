import React, { useState, useEffect, useMemo } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  Pressable,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { FontAwesome5 } from "@expo/vector-icons";
import colors, { radius, spacing } from "../../constants/theme";
import useResponsive from "../../hooks/useResponsive";
import ScreenHeader from "../../components/ScreenHeader";
import GroupCard from "../../components/community/GroupCard";
import groupService from "../../services/groupService";
import { useNotifications } from "../../context/NotificationContext";

const CATEGORIES = [
  "All",
  "Computer Science",
  "Mathematics",
  "Programming",
  "Science",
  "Competitive Exams",
  "General Studies",
];

export default function StudyGroupsScreen() {
  const router = useRouter();
  const { unreadCount } = useNotifications();
  const { horizontalPadding, centeredContainer, scale, isSmallPhone } = useResponsive();

  const [myGroups, setMyGroups] = useState([]);
  const [discoverGroups, setDiscoverGroups] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    try {
      const [mine, discover] = await Promise.all([
        groupService.getMyGroups(),
        groupService.getDiscoverGroups(selectedCategory, searchQuery),
      ]);
      setMyGroups(mine);
      setDiscoverGroups(discover);
    } catch (err) {
      console.log("Error loading groups:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedCategory, searchQuery]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleJoin = async (group) => {
    try {
      await groupService.joinGroupById(group.id || group._id);
      loadData();
    } catch (err) {
      alert("Unable to join group");
    }
  };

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
        {/* Header */}
        <ScreenHeader
          eyebrow="Peer Learning"
          title="Study Groups"
          description="Learn together, grow together."
          showNotification
          notificationCount={unreadCount}
          showBack
        />

        {/* Quick Actions */}
        <View style={styles.quickActionsRow}>
          <Pressable
            onPress={() => router.push("/community/create-group")}
            style={[styles.quickActionCard, { backgroundColor: colors.primaryLight }]}
          >
            <View style={[styles.actionIconBox, { backgroundColor: colors.primary }]}>
              <FontAwesome5 name="plus" size={14} color="#fff" />
            </View>
            <Text style={[styles.actionText, { color: colors.primary }]}>Create Group</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push("/community/join-group")}
            style={[styles.quickActionCard, { backgroundColor: colors.secondaryLight }]}
          >
            <View style={[styles.actionIconBox, { backgroundColor: colors.secondary }]}>
              <FontAwesome5 name="key" size={14} color="#fff" />
            </View>
            <Text style={[styles.actionText, { color: colors.secondary }]}>Join by Code</Text>
          </Pressable>

          <Pressable
            onPress={() => setSelectedCategory("All")}
            style={[styles.quickActionCard, { backgroundColor: colors.warningLight }]}
          >
            <View style={[styles.actionIconBox, { backgroundColor: colors.warning }]}>
              <FontAwesome5 name="compass" size={14} color="#fff" />
            </View>
            <Text style={[styles.actionText, { color: colors.warning }]}>Explore All</Text>
          </Pressable>
        </View>

        {/* My Groups Section */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { fontSize: scale(18) }]}>My Groups</Text>
          <Text style={styles.sectionBadge}>{myGroups.length}</Text>
        </View>

        {myGroups.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalScroll}
          >
            {myGroups.map((group) => (
              <GroupCard
                key={group.id || group._id}
                group={group}
                compact
                onPress={() =>
                  router.push({
                    pathname: "/community/group-details",
                    params: { id: group.id || group._id },
                  })
                }
              />
            ))}
          </ScrollView>
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>You haven't joined any groups yet.</Text>
          </View>
        )}

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <FontAwesome5 name="search" size={14} color={colors.muted} />
          <TextInput
            placeholder="Search study groups by topic..."
            placeholderTextColor={colors.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery("")}>
              <FontAwesome5 name="times-circle" size={14} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>

        {/* Category Filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
        >
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setSelectedCategory(cat)}
                style={[styles.catChip, isSelected && styles.catChipActive]}
              >
                <Text style={[styles.catChipText, isSelected && styles.catChipTextActive]}>
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Discover Groups Section */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { fontSize: scale(18) }]}>Discover Groups</Text>
          <Text style={styles.sectionCount}>
            {discoverGroups.length} available
          </Text>
        </View>

        {discoverGroups.map((group) => (
          <GroupCard
            key={group.id || group._id}
            group={group}
            showJoinButton
            onJoin={handleJoin}
            onPress={() =>
              router.push({
                pathname: "/community/group-details",
                params: { id: group.id || group._id },
              })
            }
          />
        ))}

        {discoverGroups.length === 0 && !loading && (
          <View style={styles.emptyCard}>
            <FontAwesome5 name="search" size={24} color={colors.muted} style={{ marginBottom: 8 }} />
            <Text style={styles.emptyText}>No groups found matching your search.</Text>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
  },
  quickActionsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: spacing.lg,
  },
  quickActionCard: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  actionIconBox: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  actionText: {
    fontSize: 11,
    fontWeight: "700",
    textAlign: "center",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
    marginTop: spacing.xs,
  },
  sectionTitle: {
    fontWeight: "800",
    color: colors.text,
  },
  sectionBadge: {
    backgroundColor: colors.primaryLight,
    color: colors.primary,
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  sectionCount: {
    fontSize: 12,
    color: colors.muted,
  },
  horizontalScroll: {
    paddingVertical: spacing.xs,
    marginBottom: spacing.md,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 44,
    marginBottom: spacing.sm,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    color: colors.text,
    fontSize: 14,
  },
  categoryScroll: {
    paddingVertical: spacing.xs,
    gap: 8,
    marginBottom: spacing.md,
  },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  catChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  catChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.muted,
  },
  catChipTextActive: {
    color: "#fff",
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.xl,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
    marginVertical: spacing.xs,
  },
  emptyText: {
    color: colors.muted,
    fontSize: 13,
  },
});
