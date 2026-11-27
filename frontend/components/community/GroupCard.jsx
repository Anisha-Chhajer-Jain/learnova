import React from "react";
import { StyleSheet, Text, View, Pressable } from "react-native";
import { FontAwesome5 } from "@expo/vector-icons";
import colors, { radius, shadows, spacing } from "../../constants/theme";
import Card from "../common/Card";
import Badge from "../common/Badge";

export default function GroupCard({
  group,
  onPress,
  onJoin,
  showJoinButton = false,
  compact = false,
}) {
  const {
    name,
    description,
    subject,
    category,
    membersCount = 1,
    unreadCount = 0,
    lastActivity,
    avatar = "users",
    color = colors.primary,
    isJoined = false,
  } = group;

  const hasJoinAction = showJoinButton && !isJoined;

  return (
    <Card
      onPress={hasJoinAction ? undefined : onPress}
      elevation="sm"
      style={[styles.card, compact && styles.compactCard]}
      contentStyle={styles.cardContent}
    >
      <Pressable
        onPress={hasJoinAction ? onPress : undefined}
        disabled={!hasJoinAction || !onPress}
      >
        <View style={styles.topRow}>
          <View style={[styles.avatarBox, { backgroundColor: `${color}18` }]}>
            <FontAwesome5 name={avatar} size={compact ? 16 : 20} color={color} />
          </View>

          <View style={styles.badgeWrap}>
            {unreadCount > 0 ? (
              <Badge label={`${unreadCount} new`} variant="danger" size="sm" />
            ) : (
              <Badge label={category || subject || "Study"} variant="muted" size="sm" />
            )}
          </View>
        </View>

        <Text style={[styles.title, compact && styles.compactTitle]} numberOfLines={1}>
          {name}
        </Text>

        {description ? (
          <Text style={styles.desc} numberOfLines={compact ? 1 : 2}>
            {description}
          </Text>
        ) : null}
      </Pressable>

      <View style={styles.footer}>
        <Pressable
          onPress={hasJoinAction ? onPress : undefined}
          disabled={!hasJoinAction || !onPress}
          style={styles.metaRow}
        >
          <FontAwesome5 name="user-friends" size={11} color={colors.muted} />
          <Text style={styles.metaText}>{membersCount} members</Text>
          {lastActivity ? (
            <>
              <Text style={styles.dot}>•</Text>
              <Text style={styles.metaText}>{lastActivity}</Text>
            </>
          ) : null}
        </Pressable>

        {hasJoinAction ? (
          <Pressable
            onPress={() => onJoin?.(group)}
            style={({ pressed }) => [styles.joinBtn, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
          >
            <Text style={styles.joinText}>Join</Text>
          </Pressable>
        ) : isJoined ? (
          <View style={styles.joinedTag}>
            <FontAwesome5 name="check" size={10} color={colors.success} />
            <Text style={styles.joinedText}>Joined</Text>
          </View>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
  },
  compactCard: {
    width: 220,
    marginRight: spacing.md,
    marginBottom: spacing.xs,
  },
  cardContent: {
    padding: spacing.md,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  avatarBox: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeWrap: {
    flexDirection: "row",
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 4,
  },
  compactTitle: {
    fontSize: 14,
  },
  desc: {
    color: colors.muted,
    fontSize: 12,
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
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  metaText: {
    fontSize: 11,
    color: colors.muted,
    fontWeight: "500",
  },
  dot: {
    fontSize: 11,
    color: colors.muted,
    marginHorizontal: 2,
  },
  joinBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  joinText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
  },
  joinedTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
    backgroundColor: colors.successLight,
  },
  joinedText: {
    color: colors.success,
    fontSize: 10,
    fontWeight: "700",
  },
});
