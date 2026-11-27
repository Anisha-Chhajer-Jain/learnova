import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { FontAwesome5 } from "@expo/vector-icons";
import colors, { radius, spacing } from "../../constants/theme";
import Badge from "../common/Badge";

export default function MemberCard({ member }) {
  const { name, role = "Member", streak = 1, avatar = "user" } = member;
  const isAdmin = role.toLowerCase() === "admin";

  return (
    <View style={styles.container}>
      <View style={styles.avatar}>
        <FontAwesome5 name={avatar} size={16} color={colors.primary} />
      </View>

      <View style={styles.info}>
        <Text style={styles.name}>{name}</Text>
        <View style={styles.streakRow}>
          <FontAwesome5 name="fire" size={11} color="#f97316" />
          <Text style={styles.streakText}>{streak} day streak</Text>
        </View>
      </View>

      <Badge
        label={role}
        variant={isAdmin ? "primary" : "muted"}
        size="sm"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    marginBottom: spacing.xs,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  streakRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  streakText: {
    fontSize: 11,
    color: colors.muted,
  },
});
