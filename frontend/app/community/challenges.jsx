import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import colors, { radius, spacing } from "../../constants/theme";
import useResponsive from "../../hooks/useResponsive";
import ScreenHeader from "../../components/ScreenHeader";
import ChallengeCard from "../../components/challenges/ChallengeCard";
import challengeService from "../../services/challengeService";

export default function ChallengesScreen() {
  const router = useRouter();
  const { horizontalPadding, centeredContainer, scale } = useResponsive();

  const [challenges, setChallenges] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadChallenges = async () => {
    try {
      const data = await challengeService.getUserChallenges();
      setChallenges(data);
    } catch {}
    setRefreshing(false);
  };

  useEffect(() => {
    loadChallenges();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadChallenges();
  };

  const handleJoin = async (ch) => {
    await challengeService.joinChallenge(ch.id);
    loadChallenges();
    router.push({
      pathname: "/community/challenge-progress",
      params: { id: ch.id },
    });
  };

  const activeChallenges = challenges.filter((c) => c.isJoined);
  const discoverChallenges = challenges.filter((c) => !c.isJoined);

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
        <ScreenHeader
          eyebrow="Consistency & Habits"
          title="Study Challenges"
          description="Small steps. Big achievements."
          showBack
        />

        {/* ACTIVE CHALLENGES */}
        {activeChallenges.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { fontSize: scale(18) }]}>
                Active Challenges
              </Text>
              <Text style={styles.activeBadge}>{activeChallenges.length} Active</Text>
            </View>

            {activeChallenges.map((ch) => (
              <ChallengeCard
                key={ch.id}
                challenge={ch}
                onPress={() =>
                  router.push({
                    pathname: "/community/challenge-progress",
                    params: { id: ch.id },
                  })
                }
              />
            ))}
          </View>
        ) : null}

        {/* DISCOVER CHALLENGES */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { fontSize: scale(18) }]}>
              Discover Challenges
            </Text>
            <Text style={styles.countText}>{discoverChallenges.length} available</Text>
          </View>

          {discoverChallenges.map((ch) => (
            <ChallengeCard
              key={ch.id}
              challenge={ch}
              onJoin={handleJoin}
              onPress={() =>
                router.push({
                  pathname: "/community/challenge-details",
                  params: { id: ch.id },
                })
              }
            />
          ))}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { paddingVertical: spacing.md },
  section: { marginBottom: spacing.lg },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    fontWeight: "800",
    color: colors.text,
  },
  activeBadge: {
    backgroundColor: colors.primaryLight,
    color: colors.primary,
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  countText: {
    fontSize: 12,
    color: colors.muted,
  },
});
