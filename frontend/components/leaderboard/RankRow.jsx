import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { FontAwesome5 } from "@expo/vector-icons";
import colors, { radius, spacing } from "../../constants/theme";

export default function RankRow({ user }) {
  const { rank, name, username, streak = 0, weeklyHours = 0, points = 0, isCurrentUser = false, avatar = "user" } = user;

  return (
    <View style={[styles.row, isCurrentUser && styles.currentUserRow]}>
      <Text style={[styles.rankText, isCurrentUser && styles.currentUserRank]}>
        #{rank}
      </Text>

      <View style={[styles.avatarBox, isCurrentUser && styles.currentUserAvatar]}>
        <FontAwesome5
          name={avatar}
          size={16}
          color={isCurrentUser ? "#fff" : colors.primary}
        />
      </View>

      <View style={styles.info}>
        <View style={styles.nameRow}>
          <Text style={[styles.name, isCurrentUser && styles.currentUserName]}>
            {name}
          </Text>
          {isCurrentUser ? (
            <View style={styles.youBadge}>
              <Text style={styles.youBadgeText}>YOU</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.username}>{username}</Text>
      </View>

      <View style={styles.stats}>
        <View style={styles.streakBadge}>
          <FontAwesome5 name="fire" size={11} color="#f97316" />
          <Text style={styles.streakText}>{streak}d</Text>
        </View>
        <Text style={styles.hoursText}>{weeklyHours} hrs</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 6,
  },
  currentUserRow: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
    borderWidth: 1.5,
  },
  rankText: {
    width: 28,
    fontSize: 13,
    fontWeight: "800",
    color: colors.muted,
  },
  currentUserRank: {
    color: colors.primary,
  },
  avatarBox: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  currentUserAvatar: {
    backgroundColor: colors.primary,
  },
  info: {
    flex: 1,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  name: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  currentUserName: {
    color: colors.primaryDark,
    fontWeight: "800",
  },
  youBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: radius.xs,
  },
  youBadgeText: {
    color: "#fff",
    fontSize: 8,
    fontWeight: "900",
  },
  username: {
    fontSize: 11,
    color: colors.muted,
  },
  stats: {
    alignItems: "flex-end",
    gap: 2,
  },
  streakBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  streakText: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.text,
  },
  hoursText: {
    fontSize: 11,
    color: colors.muted,
  },
});
