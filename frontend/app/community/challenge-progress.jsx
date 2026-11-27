import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  Share,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams } from "expo-router";
import { FontAwesome5 } from "@expo/vector-icons";
import colors, { radius, spacing } from "../../constants/theme";
import useResponsive from "../../hooks/useResponsive";
import ScreenHeader from "../../components/ScreenHeader";
import ProgressCalendar from "../../components/challenges/ProgressCalendar";
import BottomSheetModal from "../../components/common/BottomSheetModal";
import CustomButton from "../../src/components/CustomButton";
import challengeService from "../../services/challengeService";

export default function ChallengeProgressScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const challengeId = params.id || "ch_7day";
  const { horizontalPadding, centeredContainer, scale } = useResponsive();

  const [challenge, setChallenge] = useState(null);
  const [completedDays, setCompletedDays] = useState([1, 2, 3]);
  const [celebrationVisible, setCelebrationVisible] = useState(false);

  const loadData = async () => {
    const ch = await challengeService.getChallengeById(challengeId);
    setChallenge(ch);
  };

  useEffect(() => {
    loadData();
  }, [challengeId]);

  const handleSimulateStudySession = async () => {
    const nextDay = completedDays.length + 1;
    if (nextDay <= (challenge?.durationDays || 7)) {
      const updated = [...completedDays, nextDay];
      setCompletedDays(updated);
      await challengeService.markDayComplete(challengeId, nextDay);
      if (updated.length >= (challenge?.durationDays || 7)) {
        setCelebrationVisible(true);
      }
    }
  };

  const handleShareAchievement = async () => {
    try {
      await Share.share({
        message: `🏆 I'm crushing the ${challenge?.title} on Learnova! ${completedDays.length} consecutive days completed! #Learnova #StudyHabits`,
      });
    } catch {}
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
          eyebrow="Progress Tracker"
          title={challenge.title}
          description="Consistent daily steps lead to lasting mastery."
          showBack
        />

        {/* KPI Summary Cards */}
        <View style={styles.kpiRow}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiValue}>
              {Math.round((completedDays.length / challenge.durationDays) * 100)}%
            </Text>
            <Text style={styles.kpiLabel}>Completion</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiValue}>
              {completedDays.length}/{challenge.durationDays}
            </Text>
            <Text style={styles.kpiLabel}>Days Done</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiValue}>
              {Math.max(0, challenge.durationDays - completedDays.length)}
            </Text>
            <Text style={styles.kpiLabel}>Days Left</Text>
          </View>
        </View>

        {/* Calendar Style Day Tracker */}
        <View style={styles.section}>
          <Text style={styles.sectionHeading}>DAILY ACTIVITY CALENDAR</Text>
          <ProgressCalendar
            totalDays={challenge.durationDays}
            completedDays={completedDays}
            currentDay={completedDays.length + 1}
          />
        </View>

        {/* Log Study Session Action */}
        <View style={styles.logCard}>
          <View style={styles.logLeft}>
            <FontAwesome5 name="fire" size={24} color="#f97316" />
            <View>
              <Text style={styles.logTitle}>Log Today's Study Target</Text>
              <Text style={styles.logSub}>
                Goal: {challenge.dailyGoalMins} mins focus
              </Text>
            </View>
          </View>
          <Pressable
            onPress={handleSimulateStudySession}
            style={styles.completeDayBtn}
          >
            <FontAwesome5 name="check" size={12} color="#fff" />
            <Text style={styles.completeDayText}>Mark Done</Text>
          </Pressable>
        </View>

        {/* Celebration Modal */}
        <BottomSheetModal
          visible={celebrationVisible}
          onClose={() => setCelebrationVisible(false)}
          title="Challenge Complete!"
          subtitle="Congratulations on achieving your study goal"
        >
          <View style={styles.celebrationBody}>
            <View style={styles.badgeCelebration}>
              <FontAwesome5
                name={challenge.rewardIcon || "award"}
                size={48}
                color={colors.gold}
              />
            </View>
            <Text style={styles.celebrationBadge}>{challenge.rewardBadge}</Text>
            <Text style={styles.celebrationSub}>
              You studied every day for {challenge.durationDays} consecutive days! This achievement has been added to your profile.
            </Text>

            <CustomButton
              title="Share Achievement"
              onPress={handleShareAchievement}
              style={{ marginTop: 14 }}
            />
          </View>
        </BottomSheetModal>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { paddingVertical: spacing.md },
  kpiRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: spacing.md,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
  },
  kpiValue: {
    fontSize: 18,
    fontWeight: "900",
    color: colors.primary,
  },
  kpiLabel: {
    fontSize: 11,
    color: colors.muted,
    fontWeight: "600",
    marginTop: 2,
  },
  section: {
    marginBottom: spacing.md,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.muted,
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  logCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: spacing.xs,
  },
  logLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  logTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.text,
  },
  logSub: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 2,
  },
  completeDayBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.success,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  completeDayText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "800",
  },
  celebrationBody: {
    alignItems: "center",
    paddingVertical: 12,
  },
  badgeCelebration: {
    width: 88,
    height: 88,
    borderRadius: radius.full,
    backgroundColor: colors.warningLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  celebrationBadge: {
    fontSize: 20,
    fontWeight: "900",
    color: colors.text,
  },
  celebrationSub: {
    fontSize: 13,
    color: colors.muted,
    textAlign: "center",
    lineHeight: 19,
    marginTop: 6,
    paddingHorizontal: 16,
  },
});
