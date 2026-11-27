import React from "react";
import { StyleSheet, Text, View, Pressable } from "react-native";
import { FontAwesome5 } from "@expo/vector-icons";
import colors, { radius, spacing } from "../../constants/theme";
import Card from "../common/Card";

export default function FriendCard({ friend, onRemove }) {
  const { name, username, streak = 0, totalHours = 0, avatar = "user", status } = friend;

  return (
    <Card elevation="sm" style={styles.card}>
      <View style={styles.row}>
        <View style={styles.avatar}>
          <FontAwesome5 name={avatar} size={18} color={colors.primary} />
        </View>

        <View style={styles.body}>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.username}>{username}</Text>

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <FontAwesome5 name="fire" size={11} color="#f97316" />
              <Text style={styles.statText}>{streak} day streak</Text>
            </View>
            <Text style={styles.dot}>•</Text>
            <View style={styles.statItem}>
              <FontAwesome5 name="clock" size={11} color={colors.muted} />
              <Text style={styles.statText}>{totalHours} hrs studied</Text>
            </View>
          </View>
        </View>

        <Pressable
          onPress={() => alert(`Viewing profile of ${name}`)}
          style={styles.profileBtn}
          accessibilityLabel="View Friend Profile"
        >
          <Text style={styles.profileBtnText}>Profile</Text>
        </Pressable>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.xs,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    flex: 1,
  },
  name: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
  },
  username: {
    fontSize: 11,
    color: colors.muted,
    marginBottom: 4,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  statText: {
    fontSize: 11,
    color: colors.muted,
    fontWeight: "500",
  },
  dot: {
    color: colors.muted,
  },
  profileBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  profileBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.primary,
  },
});
