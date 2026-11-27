import React from "react";
import { StyleSheet, Text, View, Pressable } from "react-native";
import { FontAwesome5 } from "@expo/vector-icons";
import colors, { radius, spacing } from "../../constants/theme";
import Card from "../common/Card";
import Badge from "../common/Badge";

export default function SessionCard({ session, onToggleJoin }) {
  const {
    title,
    description,
    date,
    startTime,
    duration,
    host,
    participantsCount = 1,
    isJoined = false,
  } = session;

  return (
    <Card elevation="sm" style={styles.card}>
      <View style={styles.header}>
        <Badge
          label={date === "Today" ? "TODAY" : date}
          variant={date === "Today" ? "warning" : "primary"}
          size="sm"
        />
        <View style={styles.timeBadge}>
          <FontAwesome5 name="clock" size={11} color={colors.primary} />
          <Text style={styles.timeText}>
            {startTime} ({duration})
          </Text>
        </View>
      </View>

      <Text style={styles.title}>{title}</Text>
      {description ? <Text style={styles.desc}>{description}</Text> : null}

      <View style={styles.footer}>
        <View style={styles.hostRow}>
          <FontAwesome5 name="user-circle" size={14} color={colors.muted} />
          <Text style={styles.hostText}>Host: {host}</Text>
          <Text style={styles.dot}>•</Text>
          <FontAwesome5 name="users" size={11} color={colors.muted} />
          <Text style={styles.hostText}>{participantsCount} going</Text>
        </View>

        <Pressable
          onPress={() => onToggleJoin?.(session)}
          style={[styles.joinBtn, isJoined && styles.joinedBtn]}
          accessibilityRole="button"
        >
          <FontAwesome5
            name={isJoined ? "check" : "calendar-plus"}
            size={12}
            color={isJoined ? colors.success : "#fff"}
          />
          <Text style={[styles.joinText, isJoined && styles.joinedText]}>
            {isJoined ? "Joined" : "Join Session"}
          </Text>
        </Pressable>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  timeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  timeText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.primary,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 4,
  },
  desc: {
    fontSize: 12,
    color: colors.muted,
    lineHeight: 17,
    marginBottom: spacing.sm,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.xs,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  hostRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  hostText: {
    fontSize: 11,
    color: colors.muted,
    fontWeight: "500",
  },
  dot: {
    fontSize: 11,
    color: colors.muted,
  },
  joinBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  joinedBtn: {
    backgroundColor: colors.successLight,
  },
  joinText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
  },
  joinedText: {
    color: colors.success,
  },
});
