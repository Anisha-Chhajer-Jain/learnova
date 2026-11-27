import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FontAwesome5 } from "@expo/vector-icons";
import colors, { radius, spacing } from "../../constants/theme";
import useResponsive from "../../hooks/useResponsive";
import ScreenHeader from "../../components/ScreenHeader";
import Podium from "../../components/leaderboard/Podium";
import RankRow from "../../components/leaderboard/RankRow";
import socialService from "../../services/socialService";

export default function LeaderboardScreen() {
  const { horizontalPadding, centeredContainer, scale } = useResponsive();

  const [period, setPeriod] = useState("weekly"); // weekly | monthly
  const [scope, setScope] = useState("friends"); // friends | global
  const [rankedList, setRankedList] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadLeaderboard = async () => {
    setLoading(true);
    try {
      const list = await socialService.getLeaderboard({ period, scope });
      setRankedList(list);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    loadLeaderboard();
  }, [period, scope]);

  const topThree = rankedList.slice(0, 3);
  const remainingRanks = rankedList.slice(3);
  const myRank = rankedList.find((u) => u.isCurrentUser || u.id === "me");

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingHorizontal: horizontalPadding },
          centeredContainer,
        ]}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          eyebrow="Study Streaks & Hours"
          title="Leaderboard"
          description="Stay consistent. Rise together."
          showBack
        />

        {/* Toggle Filters: Weekly / Monthly & Friends / Global */}
        <View style={styles.filterCard}>
          <View style={styles.toggleRow}>
            <Pressable
              onPress={() => setPeriod("weekly")}
              style={[styles.toggleBtn, period === "weekly" && styles.toggleBtnActive]}
            >
              <Text style={[styles.toggleText, period === "weekly" && styles.toggleTextActive]}>
                Weekly
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setPeriod("monthly")}
              style={[styles.toggleBtn, period === "monthly" && styles.toggleBtnActive]}
            >
              <Text style={[styles.toggleText, period === "monthly" && styles.toggleTextActive]}>
                Monthly
              </Text>
            </Pressable>
          </View>

          <View style={styles.divider} />

          <View style={styles.toggleRow}>
            <Pressable
              onPress={() => setScope("friends")}
              style={[styles.scopeBtn, scope === "friends" && styles.scopeBtnActive]}
            >
              <FontAwesome5
                name="user-friends"
                size={11}
                color={scope === "friends" ? colors.primary : colors.muted}
              />
              <Text style={[styles.scopeText, scope === "friends" && styles.scopeTextActive]}>
                Friends
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setScope("global")}
              style={[styles.scopeBtn, scope === "global" && styles.scopeBtnActive]}
            >
              <FontAwesome5
                name="globe"
                size={11}
                color={scope === "global" ? colors.primary : colors.muted}
              />
              <Text style={[styles.scopeText, scope === "global" && styles.scopeTextActive]}>
                Global
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Podium for Top 3 */}
        {topThree.length >= 3 ? (
          <View style={styles.podiumWrapper}>
            <Podium topThree={topThree} />
          </View>
        ) : null}

        {/* Current User Spotlight Banner */}
        {myRank ? (
          <View style={styles.myRankBanner}>
            <View style={styles.myRankLeft}>
              <View style={styles.myRankCircle}>
                <Text style={styles.myRankNumber}>#{myRank.rank}</Text>
              </View>
              <View>
                <Text style={styles.myRankTitle}>Your Current Standing</Text>
                <Text style={styles.myRankSubtitle}>
                  {myRank.weeklyHours} hours • {myRank.streak} day streak
                </Text>
              </View>
            </View>
            <View style={styles.pointsPill}>
              <FontAwesome5 name="fire" size={12} color="#f97316" />
              <Text style={styles.pointsText}>{myRank.points} pts</Text>
            </View>
          </View>
        ) : null}

        {/* Ranked List for remainder */}
        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>Full Rankings</Text>
        </View>

        {remainingRanks.map((item) => (
          <RankRow key={item.id} user={item} />
        ))}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { paddingVertical: spacing.md },
  filterCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 8,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  toggleRow: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: 3,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 6,
    alignItems: "center",
    borderRadius: radius.sm,
  },
  toggleBtnActive: {
    backgroundColor: colors.surface,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  toggleText: { fontSize: 11, fontWeight: "700", color: colors.muted },
  toggleTextActive: { color: colors.primary },
  divider: { width: 1, height: 24, backgroundColor: colors.border, marginHorizontal: 6 },
  scopeBtn: {
    flex: 1,
    flexDirection: "row",
    gap: 4,
    paddingVertical: 6,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.sm,
  },
  scopeBtnActive: {
    backgroundColor: colors.surface,
  },
  scopeText: { fontSize: 11, fontWeight: "700", color: colors.muted },
  scopeTextActive: { color: colors.primary },
  podiumWrapper: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  myRankBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  myRankLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  myRankCircle: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  myRankNumber: { color: "#fff", fontSize: 14, fontWeight: "900" },
  myRankTitle: { fontSize: 13, fontWeight: "800", color: colors.text },
  myRankSubtitle: { fontSize: 11, color: colors.muted, marginTop: 2 },
  pointsPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  pointsText: { fontSize: 11, fontWeight: "800", color: colors.primary },
  listHeader: { marginTop: spacing.xs, marginBottom: spacing.sm },
  listTitle: { fontSize: 14, fontWeight: "800", color: colors.text },
});
