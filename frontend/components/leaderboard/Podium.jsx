import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { FontAwesome5 } from "@expo/vector-icons";
import colors, { radius, spacing } from "../../constants/theme";

export default function Podium({ topThree }) {
  if (!topThree || topThree.length < 3) return null;

  // topThree: [rank1, rank2, rank3]
  const [first, second, third] = topThree;

  return (
    <View style={styles.container}>
      {/* 2nd Place (Left) */}
      <View style={[styles.podiumColumn, styles.colSecond]}>
        <View style={[styles.avatarBox, styles.avatarSecond]}>
          <FontAwesome5 name={second.avatar || "user"} size={20} color={colors.text} />
          <View style={[styles.rankBadge, { backgroundColor: colors.silver }]}>
            <Text style={styles.rankBadgeText}>2</Text>
          </View>
        </View>
        <Text style={styles.name} numberOfLines={1}>
          {second.name}
        </Text>
        <View style={styles.streakRow}>
          <FontAwesome5 name="fire" size={10} color="#f97316" />
          <Text style={styles.streakText}>{second.streak}d</Text>
        </View>
        <View style={[styles.podiumBlock, styles.blockSecond]}>
          <Text style={styles.hoursText}>{second.weeklyHours}h</Text>
        </View>
      </View>

      {/* 1st Place (Center - Elevated) */}
      <View style={[styles.podiumColumn, styles.colFirst]}>
        <View style={styles.crownBox}>
          <FontAwesome5 name="crown" size={16} color={colors.gold} />
        </View>
        <View style={[styles.avatarBox, styles.avatarFirst]}>
          <FontAwesome5 name={first.avatar || "user"} size={26} color={colors.primary} />
          <View style={[styles.rankBadge, { backgroundColor: colors.gold }]}>
            <Text style={styles.rankBadgeText}>1</Text>
          </View>
        </View>
        <Text style={[styles.name, styles.nameFirst]} numberOfLines={1}>
          {first.name}
        </Text>
        <View style={styles.streakRow}>
          <FontAwesome5 name="fire" size={11} color="#f97316" />
          <Text style={styles.streakText}>{first.streak}d streak</Text>
        </View>
        <View style={[styles.podiumBlock, styles.blockFirst]}>
          <Text style={[styles.hoursText, styles.hoursFirst]}>{first.weeklyHours}h</Text>
          <Text style={styles.winnerLabel}>CHAMPION</Text>
        </View>
      </View>

      {/* 3rd Place (Right) */}
      <View style={[styles.podiumColumn, styles.colThird]}>
        <View style={[styles.avatarBox, styles.avatarThird]}>
          <FontAwesome5 name={third.avatar || "user"} size={18} color={colors.text} />
          <View style={[styles.rankBadge, { backgroundColor: colors.bronze }]}>
            <Text style={styles.rankBadgeText}>3</Text>
          </View>
        </View>
        <Text style={styles.name} numberOfLines={1}>
          {third.name}
        </Text>
        <View style={styles.streakRow}>
          <FontAwesome5 name="fire" size={10} color="#f97316" />
          <Text style={styles.streakText}>{third.streak}d</Text>
        </View>
        <View style={[styles.podiumBlock, styles.blockThird]}>
          <Text style={styles.hoursText}>{third.weeklyHours}h</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "center",
    paddingTop: 16,
    paddingBottom: 4,
    gap: 12,
  },
  podiumColumn: {
    alignItems: "center",
    flex: 1,
  },
  colSecond: {
    zIndex: 1,
  },
  colFirst: {
    zIndex: 3,
  },
  colThird: {
    zIndex: 1,
  },
  crownBox: {
    marginBottom: 2,
  },
  avatarBox: {
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    borderWidth: 2,
  },
  avatarFirst: {
    width: 64,
    height: 64,
    backgroundColor: colors.primaryLight,
    borderColor: colors.gold,
  },
  avatarSecond: {
    width: 52,
    height: 52,
    backgroundColor: colors.surface,
    borderColor: colors.silver,
  },
  avatarThird: {
    width: 48,
    height: 48,
    backgroundColor: colors.surface,
    borderColor: colors.bronze,
  },
  rankBadge: {
    position: "absolute",
    bottom: -4,
    width: 20,
    height: 20,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  rankBadgeText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "900",
  },
  name: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.text,
    marginTop: 8,
  },
  nameFirst: {
    fontSize: 13,
    fontWeight: "800",
  },
  streakRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginTop: 2,
  },
  streakText: {
    fontSize: 10,
    fontWeight: "600",
    color: colors.muted,
  },
  podiumBlock: {
    width: "100%",
    borderTopLeftRadius: radius.md,
    borderTopRightRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  blockFirst: {
    height: 86,
    backgroundColor: colors.primary,
  },
  blockSecond: {
    height: 64,
    backgroundColor: colors.secondary,
  },
  blockThird: {
    height: 48,
    backgroundColor: "#6366f1",
  },
  hoursText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "800",
  },
  hoursFirst: {
    fontSize: 16,
  },
  winnerLabel: {
    color: colors.gold,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1,
    marginTop: 2,
  },
});
