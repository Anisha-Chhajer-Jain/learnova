import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FontAwesome5 } from "@expo/vector-icons";
import { useRouter, usePathname } from "expo-router";
import { useDrawer } from "../context/DrawerContext";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import colors, { radius, spacing } from "../constants/theme";

const SCREEN_WIDTH = Dimensions.get("window").width;
const DRAWER_WIDTH = Math.min(SCREEN_WIDTH * 0.82, 320);

export default function AppDrawer() {
  const router = useRouter();
  const pathname = usePathname();
  const { isOpen, closeDrawer } = useDrawer();
  const { user, signOut } = useAuth();
  const { unreadCount } = useNotifications();

  const [showHelpModal, setShowHelpModal] = useState(false);

  // Animation values
  const translateX = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isOpen) {
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: -DRAWER_WIDTH,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isOpen, translateX, backdropOpacity]);

  if (!isOpen) return null;

  const navigateTo = (route) => {
    closeDrawer();
    setTimeout(() => {
      router.push(route);
    }, 150);
  };

  const handleLogout = () => {
    Alert.alert("Log Out", "Are you sure you want to log out of Learnova?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log Out",
        style: "destructive",
        onPress: async () => {
          closeDrawer();
          await signOut();
          router.replace("/auth/login");
        },
      },
    ]);
  };

  const handleShareApp = () => {
    Share.share({
      title: "Learnova – AI Study Companion",
      message:
        "Check out Learnova – the AI-powered study companion that helps you organize notes, plan revision, and study smarter!",
    });
  };

  // User details
  const userName = user?.name || "Learnova Student";
  const userEmail = user?.email || "student@learnova.app";
  const userInitials = userName
    .split(" ")
    .map((w) => w[0]?.toUpperCase() || "")
    .slice(0, 2)
    .join("");

  const DRAWER_SECTIONS = [
    {
      title: "CORE STUDY",
      items: [
        { label: "Dashboard", icon: "home", route: "/home" },
        { label: "AI Study Assistant", icon: "robot", route: "/ai-assistant" },
        { label: "Study Planner", icon: "calendar-alt", route: "/planner" },
        { label: "My Tasks", icon: "tasks", route: "/tasks" },
        { label: "Study Notes", icon: "sticky-note", route: "/notes" },
        { label: "Subjects", icon: "book", route: "/notes/subjects" },
        { label: "Focus Timer", icon: "bullseye", route: "/focus" },
      ],
    },
    {
      title: "LEARNING TOOLS",
      items: [
        { label: "Study Groups", icon: "users", route: "/community/study-groups" },
        { label: "Flashcards", icon: "clone", route: "/ai-assistant/flashcards" },
        { label: "Quizzes", icon: "question-circle", route: "/ai-assistant/quiz-generator" },
        { label: "PDF Summarizer", icon: "file-pdf", route: "/ai-assistant/pdf-summarizer" },
        { label: "Bookmarks", icon: "bookmark", route: "/notes/bookmarks" },
        { label: "Revision Planner", icon: "sync-alt", route: "/ai-assistant/smart-revision" },
        { label: "Analytics", icon: "chart-bar", route: "/progress" },
      ],
    },
    {
      title: "COMMUNICATION & ACCOUNT",
      items: [
        {
          label: "Notifications",
          icon: "bell",
          route: "/notifications",
          badge: unreadCount > 0 ? (unreadCount > 99 ? "99+" : unreadCount) : null,
        },
        { label: "Phone Contacts", icon: "address-book", route: "/contacts" },
        { label: "Settings & Profile", icon: "user-cog", route: "/profile" },
      ],
    },
  ];

  return (
    <View style={styles.overlay} pointerEvents="auto">
      {/* Dimmed Backdrop */}
      <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={closeDrawer} />
      </Animated.View>

      {/* Sliding Drawer Panel */}
      <Animated.View
        style={[
          styles.panel,
          { width: DRAWER_WIDTH, transform: [{ translateX }] },
        ]}
      >
        <SafeAreaView style={styles.safeArea} edges={["top", "bottom", "left"]}>
          {/* Header with App Logo & Close Button */}
          <View style={styles.topBar}>
            <View style={styles.brandRow}>
              <View style={styles.logoBadge}>
                <FontAwesome5 name="graduation-cap" size={18} color="#fff" />
              </View>
              <View>
                <Text style={styles.brandName}>Learnova</Text>
                <Text style={styles.brandTagline}>AI Study Companion</Text>
              </View>
            </View>
            <Pressable
              onPress={closeDrawer}
              style={({ pressed }) => [styles.closeBtn, pressed && { opacity: 0.6 }]}
              hitSlop={8}
              accessibilityLabel="Close menu"
            >
              <FontAwesome5 name="times" size={16} color={colors.textSecondary || "#64748b"} />
            </Pressable>
          </View>

          {/* User Profile Card */}
          <Pressable
            style={({ pressed }) => [styles.profileCard, pressed && { opacity: 0.85 }]}
            onPress={() => navigateTo("/profile")}
          >
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{userInitials || "L"}</Text>
            </View>
            <View style={styles.profileText}>
              <Text style={styles.profileName} numberOfLines={1}>
                {userName}
              </Text>
              <Text style={styles.profileEmail} numberOfLines={1}>
                {userEmail}
              </Text>
            </View>
            <FontAwesome5 name="chevron-right" size={12} color={colors.muted || "#94a3b8"} />
          </Pressable>

          {/* Menu Items */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {DRAWER_SECTIONS.map((section, sIdx) => (
              <View key={section.title} style={styles.sectionWrap}>
                <Text style={styles.sectionTitle}>{section.title}</Text>
                {section.items.map((item) => {
                  const isActive =
                    pathname === item.route ||
                    (item.route !== "/home" && pathname?.startsWith(item.route));

                  return (
                    <Pressable
                      key={item.route}
                      onPress={() => navigateTo(item.route)}
                      style={({ pressed }) => [
                        styles.menuItem,
                        isActive && styles.menuItemActive,
                        pressed && styles.menuItemPressed,
                      ]}
                    >
                      <View
                        style={[
                          styles.menuIconWrap,
                          isActive && styles.menuIconWrapActive,
                        ]}
                      >
                        <FontAwesome5
                          name={item.icon}
                          size={15}
                          color={isActive ? colors.primary : colors.textSecondary || "#64748b"}
                        />
                      </View>
                      <Text
                        style={[
                          styles.menuLabel,
                          isActive && styles.menuLabelActive,
                        ]}
                        numberOfLines={1}
                      >
                        {item.label}
                      </Text>
                      {item.badge ? (
                        <View style={styles.badgePill}>
                          <Text style={styles.badgeText}>{item.badge}</Text>
                        </View>
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            ))}

            <View style={styles.divider} />

            {/* Help & Support Button */}
            <Pressable
              onPress={() => {
                closeDrawer();
                setShowHelpModal(true);
              }}
              style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}
            >
              <View style={styles.menuIconWrap}>
                <FontAwesome5 name="question-circle" size={15} color="#0284c7" />
              </View>
              <Text style={styles.menuLabel}>Help & Support</Text>
            </Pressable>

            {/* Share App Button */}
            <Pressable
              onPress={handleShareApp}
              style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}
            >
              <View style={styles.menuIconWrap}>
                <FontAwesome5 name="share-alt" size={14} color="#d97706" />
              </View>
              <Text style={styles.menuLabel}>Share Learnova</Text>
            </Pressable>

            {/* Logout Button */}
            <Pressable
              onPress={handleLogout}
              style={({ pressed }) => [
                styles.menuItem,
                styles.logoutItem,
                pressed && styles.menuItemPressed,
              ]}
            >
              <View style={[styles.menuIconWrap, { backgroundColor: "#fee2e2" }]}>
                <FontAwesome5 name="sign-out-alt" size={14} color="#dc2626" />
              </View>
              <Text style={[styles.menuLabel, { color: "#dc2626", fontWeight: "700" }]}>
                Log Out
              </Text>
            </Pressable>
          </ScrollView>

          {/* Footer Version */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Learnova v1.0.0 • Production Build</Text>
          </View>
        </SafeAreaView>
      </Animated.View>

      {/* Help & Support Modal */}
      <Modal
        visible={showHelpModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowHelpModal(false)}
      >
        <Pressable
          style={styles.helpBackdrop}
          onPress={() => setShowHelpModal(false)}
        >
          <View style={styles.helpModalCard}>
            <View style={styles.helpHeader}>
              <View style={styles.helpBadge}>
                <FontAwesome5 name="life-ring" size={20} color="#0284c7" />
              </View>
              <Text style={styles.helpTitle}>Help & Support</Text>
            </View>
            <Text style={styles.helpBody}>
              Learnova is your smart study companion designed to optimize academic productivity.
            </Text>
            <View style={styles.helpList}>
              <Text style={styles.helpItem}>
                • <Text style={styles.bold}>AI Assistant</Text>: Generate flashcards, quizzes & summaries.
              </Text>
              <Text style={styles.helpItem}>
                • <Text style={styles.bold}>Focus Timer</Text>: Strict Pomodoro timer with distraction feedback.
              </Text>
              <Text style={styles.helpItem}>
                • <Text style={styles.bold}>Study Notes</Text>: Create and synchronize rich study notes.
              </Text>
              <Text style={styles.helpItem}>
                • <Text style={styles.bold}>Contacts Sync</Text>: Connect with classmates and study partners.
              </Text>
            </View>
            <Pressable
              style={styles.helpCloseBtn}
              onPress={() => setShowHelpModal(false)}
            >
              <Text style={styles.helpCloseText}>Got It</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 99999,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
  },
  panel: {
    height: "100%",
    backgroundColor: colors.surface || "#ffffff",
    shadowColor: "#000",
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 24,
  },
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface || "#ffffff",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border || "#e2e8f0",
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  logoBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primary || "#4f46e5",
    alignItems: "center",
    justifyContent: "center",
  },
  brandName: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.text || "#0f172a",
    letterSpacing: -0.3,
  },
  brandTagline: {
    fontSize: 11,
    color: colors.muted || "#64748b",
    fontWeight: "600",
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#f1f5f9",
    alignItems: "center",
    justifyContent: "center",
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginTop: 14,
    marginBottom: 8,
    padding: 12,
    backgroundColor: "#f8fafc",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border || "#e2e8f0",
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary || "#4f46e5",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  avatarText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "800",
  },
  profileText: {
    flex: 1,
    minWidth: 0,
  },
  profileName: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text || "#0f172a",
  },
  profileEmail: {
    fontSize: 11,
    color: colors.muted || "#64748b",
    marginTop: 2,
  },
  scrollContent: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 24,
  },
  sectionWrap: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: "800",
    color: colors.muted || "#94a3b8",
    letterSpacing: 0.8,
    marginLeft: 12,
    marginBottom: 6,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 3,
  },
  menuItemActive: {
    backgroundColor: "#eef2ff",
  },
  menuItemPressed: {
    backgroundColor: "#f1f5f9",
  },
  menuIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: "#f1f5f9",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  menuIconWrapActive: {
    backgroundColor: "#e0e7ff",
  },
  menuLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: colors.text || "#334155",
  },
  menuLabelActive: {
    color: colors.primary || "#4f46e5",
    fontWeight: "800",
  },
  badgePill: {
    backgroundColor: colors.primary || "#4f46e5",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  badgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "800",
  },
  divider: {
    height: 1,
    backgroundColor: colors.border || "#e2e8f0",
    marginVertical: 10,
    marginHorizontal: 8,
  },
  logoutItem: {
    marginTop: 6,
  },
  footer: {
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border || "#e2e8f0",
    alignItems: "center",
  },
  footerText: {
    fontSize: 11,
    color: colors.muted || "#94a3b8",
    fontWeight: "600",
  },
  helpBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  helpModalCard: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 20,
  },
  helpHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  helpBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#e0f2fe",
    alignItems: "center",
    justifyContent: "center",
  },
  helpTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0f172a",
  },
  helpBody: {
    fontSize: 13,
    color: "#475569",
    lineHeight: 18,
    marginBottom: 14,
  },
  helpList: {
    backgroundColor: "#f8fafc",
    padding: 12,
    borderRadius: 12,
    gap: 8,
    marginBottom: 18,
  },
  helpItem: {
    fontSize: 12,
    color: "#334155",
    lineHeight: 17,
  },
  bold: {
    fontWeight: "700",
    color: "#0f172a",
  },
  helpCloseBtn: {
    backgroundColor: colors.primary || "#4f46e5",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  helpCloseText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
  },
});
