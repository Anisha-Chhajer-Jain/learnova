import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams } from "expo-router";
import { FontAwesome5 } from "@expo/vector-icons";
import colors, { radius, spacing } from "../../constants/theme";
import useResponsive from "../../hooks/useResponsive";
import ScreenHeader from "../../components/ScreenHeader";
import CustomButton from "../../src/components/CustomButton";
import Card from "../../components/common/Card";
import challengeService from "../../services/challengeService";

export default function ChallengeDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const challengeId = params.id || "ch_7day";
  const { horizontalPadding, centeredContainer, scale } = useResponsive();

  const [challenge, setChallenge] = useState(null);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    async function load() {
      const ch = await challengeService.getChallengeById(challengeId);
      setChallenge(ch);
    }
    load();
  }, [challengeId]);

  const handleJoin = async () => {
    setJoining(true);
    await challengeService.joinChallenge(challengeId);
    setJoining(false);
    router.replace({
      pathname: "/community/challenge-progress",
      params: { id: challengeId },
    });
  };

  if (!challenge) return null;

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
          eyebrow={`${challenge.durationDays}-Day Challenge`}
          title={challenge.title}
          description={challenge.subtitle}
          showBack
        />

        {/* Hero Card */}
        <Card elevation="md" style={styles.heroCard}>
          <View style={styles.rewardIconWrap}>
            <FontAwesome5
              name={challenge.rewardIcon || "award"}
              size={36}
              color={challenge.badgeColor || colors.primary}
            />
          </View>
          <Text style={styles.rewardBadgeTitle}>{challenge.rewardBadge}</Text>
          <Text style={styles.rewardBadgeSub}>Unlock this achievement upon completion</Text>

          {/* Quick Stats Grid */}
          <View style={styles.statsGrid}>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{challenge.durationDays}</Text>
              <Text style={styles.statLabel}>Days</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{challenge.dailyGoalMins}m</Text>
              <Text style={styles.statLabel}>Daily Goal</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{challenge.participantsCount}</Text>
              <Text style={styles.statLabel}>Students</Text>
            </View>
          </View>
        </Card>

        {/* Description & Rules */}
        <View style={styles.cardSection}>
          <Text style={styles.sectionHeading}>OVERVIEW & PURPOSE</Text>
          <Text style={styles.descText}>{challenge.description}</Text>
        </View>

        <View style={styles.cardSection}>
          <Text style={styles.sectionHeading}>CHALLENGE RULES</Text>
          {challenge.rules?.map((rule, idx) => (
            <View key={idx} style={styles.ruleRow}>
              <FontAwesome5 name="check-circle" size={14} color={colors.success} />
              <Text style={styles.ruleText}>{rule}</Text>
            </View>
          ))}
        </View>

        {/* Join CTA */}
        <CustomButton
          title={challenge.isJoined ? "View Challenge Progress" : "Accept & Join Challenge"}
          onPress={handleJoin}
          loading={joining}
          style={{ marginTop: 20 }}
        />

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { paddingVertical: spacing.md },
  heroCard: {
    padding: spacing.xl,
    alignItems: "center",
    marginBottom: spacing.md,
  },
  rewardIconWrap: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  rewardBadgeTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: colors.text,
  },
  rewardBadgeSub: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    backgroundColor: colors.background,
    borderRadius: radius.md,
    paddingVertical: 12,
  },
  statBox: {
    flex: 1,
    alignItems: "center",
  },
  statNum: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.primary,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.muted,
    marginTop: 2,
  },
  divider: {
    width: 1,
    height: 24,
    backgroundColor: colors.border,
  },
  cardSection: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.muted,
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  descText: {
    fontSize: 13,
    color: colors.text,
    lineHeight: 20,
  },
  ruleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 8,
  },
  ruleText: {
    fontSize: 13,
    color: colors.text,
  },
});
