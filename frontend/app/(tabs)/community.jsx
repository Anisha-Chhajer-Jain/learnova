import React from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { FontAwesome5 } from "@expo/vector-icons";
import colors, { radius, spacing } from "../../constants/theme";
import useResponsive from "../../hooks/useResponsive";
import ScreenHeader from "../../components/ScreenHeader";
import Card from "../../components/common/Card";
import Badge from "../../components/common/Badge";
import { useNotifications } from "../../context/NotificationContext";

export default function CommunityHubScreen() {
  const router = useRouter();
  const { unreadCount } = useNotifications();
  const { horizontalPadding, centeredContainer, scale, isSmallPhone } = useResponsive();

  const SECTIONS = [
    {
      title: "Study Groups",
      subtitle: "Join peer groups, discuss topics & share notes",
      icon: "users",
      color: colors.primary,
      bg: colors.primaryLight,
      badge: "5 Active",
      route: "/community/study-groups",
    },
    {
      title: "Friends & Streaks",
      subtitle: "Add classmates and compare study streaks",
      icon: "user-friends",
      color: "#10b981",
      bg: "#ecfdf5",
      badge: "5 Friends",
      route: "/community/friends",
    },
    {
      title: "Leaderboard",
      subtitle: "Podium rankings, weekly hours & streaks",
      icon: "trophy",
      color: colors.warning,
      bg: colors.warningLight,
      badge: "Rank #4",
      route: "/community/leaderboard",
    },
    {
      title: "Study Challenges",
      subtitle: "7-Day and 30-Day consistency challenges",
      icon: "medal",
      color: "#ec4899",
      bg: "#fdf2f8",
      badge: "1 Active",
      route: "/community/challenges",
    },
  ];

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
          eyebrow="Peer Learning & Motivation"
          title="Community"
          description="Learn together, grow together, and stay motivated."
          showNotification
          notificationCount={unreadCount}
        />

        {/* AI Voice Assistant Banner */}
        <Pressable
          onPress={() => router.push("/ai-assistant/voice")}
          style={styles.voiceBanner}
        >
          <View style={styles.voiceLeft}>
            <View style={styles.micCircle}>
              <FontAwesome5 name="microphone" size={18} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.voiceTitle}>AI Voice Assistant</Text>
              <Text style={styles.voiceSub}>
                Ask academic questions using your voice
              </Text>
            </View>
          </View>
          <View style={styles.voiceBtn}>
            <Text style={styles.voiceBtnText}>Try Voice</Text>
            <FontAwesome5 name="arrow-right" size={11} color="#fff" />
          </View>
        </Pressable>

        {/* 4 Main Community Modules */}
        <View style={styles.grid}>
          {SECTIONS.map((sec) => (
            <Card
              key={sec.title}
              elevation="sm"
              onPress={() => router.push(sec.route)}
              style={styles.moduleCard}
            >
              <View style={styles.cardHeader}>
                <View style={[styles.iconBox, { backgroundColor: sec.bg }]}>
                  <FontAwesome5 name={sec.icon} size={20} color={sec.color} />
                </View>
                <Badge label={sec.badge} variant="muted" size="sm" />
              </View>

              <Text style={[styles.moduleTitle, { fontSize: scale(16) }]}>
                {sec.title}
              </Text>
              <Text style={styles.moduleSubtitle}>{sec.subtitle}</Text>

              <View style={styles.cardFooter}>
                <Text style={[styles.exploreText, { color: sec.color }]}>
                  Open Section
                </Text>
                <FontAwesome5 name="chevron-right" size={11} color={sec.color} />
              </View>
            </Card>
          ))}
        </View>

        {/* Quick Join With Invite Code Box */}
        <Card elevation="sm" style={styles.inviteBox}>
          <View style={styles.inviteRow}>
            <View style={styles.inviteIcon}>
              <FontAwesome5 name="key" size={18} color={colors.secondary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.inviteTitle}>Have an Invite Code?</Text>
              <Text style={styles.inviteDesc}>
                Instantly join private classmate study groups with a code.
              </Text>
            </View>
            <Pressable
              onPress={() => router.push("/community/join-group")}
              style={styles.joinCodeBtn}
            >
              <Text style={styles.joinCodeText}>Enter Code</Text>
            </Pressable>
          </View>
        </Card>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { paddingVertical: spacing.md },
  voiceBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    padding: spacing.md,
    marginBottom: spacing.lg,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  voiceLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  micCircle: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  voiceTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#fff",
  },
  voiceSub: {
    fontSize: 11,
    color: "rgba(255,255,255,0.85)",
    marginTop: 2,
  },
  voiceBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.25)",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  voiceBtnText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "800",
  },
  grid: {
    gap: 12,
    marginBottom: spacing.md,
  },
  moduleCard: {
    padding: spacing.md,
  },
  cardHeader: {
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
  moduleTitle: {
    fontWeight: "800",
    color: colors.text,
    marginBottom: 4,
  },
  moduleSubtitle: {
    fontSize: 12,
    color: colors.muted,
    lineHeight: 17,
    marginBottom: spacing.md,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  exploreText: {
    fontSize: 12,
    fontWeight: "700",
  },
  inviteBox: {
    padding: spacing.md,
    backgroundColor: colors.surface,
  },
  inviteRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  inviteIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.secondaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  inviteTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.text,
  },
  inviteDesc: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 2,
  },
  joinCodeBtn: {
    backgroundColor: colors.secondary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  joinCodeText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "800",
  },
});
