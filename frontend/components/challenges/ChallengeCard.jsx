import React from "react";
import { StyleSheet, Text, View, Pressable } from "react-native";
import { FontAwesome5 } from "@expo/vector-icons";
import colors, { radius, spacing } from "../../constants/theme";
import Card from "../common/Card";
import Badge from "../common/Badge";

export default function ChallengeCard({
  challenge,
  onPress,
  onJoin,
}) {
  const {
    title,
    subtitle,
    durationDays,
    dailyGoalMins,
    rewardBadge,
    rewardIcon = "award",
    badgeColor = colors.primary,
    isJoined = false,
    progressPercent = 0,
    completedDaysCount = 0,
    remainingDays = 0,
    isCompleted = false,
  } = challenge;

  const hasJoinAction = !isJoined;

  return (
    <Card elevation="sm" onPress={hasJoinAction ? undefined : onPress} style={styles.card}>
      <Pressable
        onPress={hasJoinAction ? onPress : undefined}
        disabled={!hasJoinAction || !onPress}
      >
        <View style={styles.header}>
          <View style={[styles.iconBox, { backgroundColor: `${badgeColor}18` }]}>
            <FontAwesome5 name={rewardIcon} size={20} color={badgeColor} />
          </View>

          <View style={styles.badgeWrap}>
            {isCompleted ? (
              <Badge label="COMPLETED" variant="success" size="sm" />
            ) : isJoined ? (
              <Badge label="IN PROGRESS" variant="primary" size="sm" />
            ) : (
              <Badge label={`${durationDays} DAYS`} variant="muted" size="sm" />
            )}
          </View>
        </View>

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle} numberOfLines={2}>
          {subtitle}
        </Text>

        {/* If Joined: show progress bar */}
        {isJoined ? (
          <View style={styles.progressSection}>
            <View style={styles.progressMeta}>
              <Text style={styles.progressLabel}>
                {completedDaysCount}/{durationDays} Days Completed
              </Text>
              <Text style={styles.progressPercent}>{progressPercent}%</Text>
            </View>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${progressPercent}%`,
                    backgroundColor: isCompleted ? colors.success : colors.primary,
                  },
                ]}
              />
            </View>
          </View>
        ) : (
          /* If Not Joined: show specs */
          <View style={styles.specsRow}>
            <View style={styles.specItem}>
              <FontAwesome5 name="bullseye" size={12} color={colors.primary} />
              <Text style={styles.specText}>{dailyGoalMins} mins/day</Text>
            </View>
            <Text style={styles.dot}>•</Text>
            <View style={styles.specItem}>
              <FontAwesome5 name="award" size={12} color={colors.warning} />
              <Text style={styles.specText}>{rewardBadge}</Text>
            </View>
          </View>
        )}
      </Pressable>

      <View style={styles.footer}>
        <Text style={styles.targetHint}>
          Goal: {dailyGoalMins}m daily study
        </Text>

        {!isJoined ? (
          <Pressable
            onPress={() => onJoin?.(challenge)}
            style={({ pressed }) => [styles.joinBtn, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
          >
            <Text style={styles.joinBtnText}>Join Challenge</Text>
          </Pressable>
        ) : (
          <View style={styles.viewProgressBtn}>
            <Text style={styles.viewProgressText}>View Tracker</Text>
            <FontAwesome5 name="chevron-right" size={10} color={colors.primary} />
          </View>
        )}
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
  iconBox: {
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
    fontSize: 16,
    fontWeight: "800",
    color: colors.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12,
    color: colors.muted,
    lineHeight: 17,
    marginBottom: spacing.md,
  },
  progressSection: {
    marginBottom: spacing.md,
  },
  progressMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  progressLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.text,
  },
  progressPercent: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.primary,
  },
  progressBar: {
    height: 7,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: radius.full,
  },
  specsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: spacing.md,
    backgroundColor: colors.background,
    padding: 8,
    borderRadius: radius.md,
  },
  specItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  specText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.text,
  },
  dot: {
    color: colors.muted,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  targetHint: {
    fontSize: 11,
    color: colors.muted,
    fontWeight: "500",
  },
  joinBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  joinBtnText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
  },
  viewProgressBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  viewProgressText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: "700",
  },
});
