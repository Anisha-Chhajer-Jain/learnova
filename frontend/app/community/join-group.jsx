import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  Pressable,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import * as Clipboard from "expo-clipboard";
import { FontAwesome5 } from "@expo/vector-icons";
import colors, { radius, spacing } from "../../constants/theme";
import useResponsive from "../../hooks/useResponsive";
import ScreenHeader from "../../components/ScreenHeader";
import CustomButton from "../../src/components/CustomButton";
import Card from "../../components/common/Card";
import groupService from "../../services/groupService";

export default function JoinGroupScreen() {
  const router = useRouter();
  const { horizontalPadding, centeredContainer, scale } = useResponsive();

  const [inviteCode, setInviteCode] = useState("");
  const [previewGroup, setPreviewGroup] = useState(null);
  const [loading, setLoading] = useState(false);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState("");

  const handlePaste = async () => {
    try {
      const text = await Clipboard.getStringAsync();
      if (text) {
        setInviteCode(text.trim());
        validateCode(text.trim());
      }
    } catch {}
  };

  const validateCode = async (codeToTest) => {
    const code = codeToTest || inviteCode;
    if (!code.trim()) {
      setError("Please enter a valid invite code");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const all = await groupService.getAllGroups();
      const match = all.find(
        (g) => g.inviteCode?.toUpperCase() === code.trim().toUpperCase()
      );
      if (match) {
        setPreviewGroup(match);
      } else {
        setPreviewGroup(null);
        setError("No group found with this invite code. Check spelling.");
      }
    } catch (e) {
      setError("Error checking invite code.");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmJoin = async () => {
    if (!previewGroup) return;
    setJoining(true);
    try {
      await groupService.joinGroupWithCode(inviteCode);
      Alert.alert(
        "Welcome!",
        `You have joined ${previewGroup.name}!`,
        [
          {
            text: "Go to Group",
            onPress: () =>
              router.replace({
                pathname: "/community/group-details",
                params: { id: previewGroup.id || previewGroup._id },
              }),
          },
        ]
      );
    } catch (err) {
      Alert.alert("Join Failed", err.message || "Could not join group.");
    } finally {
      setJoining(false);
    }
  };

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
          eyebrow="Direct Invite"
          title="Join a Group"
          description="Enter an invite code provided by a classmate or group admin."
          showBack
        />

        {/* Input Card */}
        <View style={styles.card}>
          <Text style={styles.label}>ENTER INVITE CODE</Text>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder="e.g. ALGO-2026"
              placeholderTextColor={colors.muted}
              value={inviteCode}
              onChangeText={(val) => {
                setInviteCode(val);
                if (error) setError("");
              }}
              autoCapitalize="characters"
            />
            <Pressable onPress={handlePaste} style={styles.pasteBtn}>
              <FontAwesome5 name="paste" size={13} color={colors.primary} />
              <Text style={styles.pasteText}>Paste</Text>
            </Pressable>
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <CustomButton
            title="Check Code"
            onPress={() => validateCode()}
            loading={loading}
            style={{ marginTop: 8 }}
          />
        </View>

        {/* Preview Card */}
        {previewGroup ? (
          <View style={styles.previewSection}>
            <Text style={styles.previewHeading}>GROUP PREVIEW</Text>
            <Card elevation="md" style={styles.previewCard}>
              <View style={styles.previewHeader}>
                <View style={[styles.avatar, { backgroundColor: `${previewGroup.color || colors.primary}20` }]}>
                  <FontAwesome5
                    name={previewGroup.avatar || "users"}
                    size={22}
                    color={previewGroup.color || colors.primary}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.previewName}>{previewGroup.name}</Text>
                  <Text style={styles.previewSubject}>{previewGroup.subject}</Text>
                </View>
              </View>

              <Text style={styles.previewDesc}>{previewGroup.description}</Text>

              <View style={styles.metaRow}>
                <FontAwesome5 name="users" size={12} color={colors.muted} />
                <Text style={styles.metaText}>
                  {previewGroup.membersCount || 1} members enrolled
                </Text>
                <Text style={styles.dot}>•</Text>
                <Text style={styles.metaText}>Admin: {previewGroup.adminName || "Faculty"}</Text>
              </View>

              <CustomButton
                title="Confirm & Join Group"
                onPress={handleConfirmJoin}
                loading={joining}
                style={{ marginTop: 14 }}
              />
            </Card>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { paddingVertical: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  label: { fontSize: 11, fontWeight: "800", color: colors.muted, letterSpacing: 1.2 },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    height: 48,
  },
  input: { flex: 1, color: colors.text, fontSize: 16, fontWeight: "700", letterSpacing: 1 },
  pasteBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.full,
  },
  pasteText: { color: colors.primary, fontSize: 12, fontWeight: "700" },
  errorText: { color: colors.danger, fontSize: 12, marginTop: -4 },
  previewSection: { marginTop: spacing.xl, gap: 10 },
  previewHeading: { fontSize: 11, fontWeight: "800", color: colors.muted, letterSpacing: 1.2 },
  previewCard: { padding: spacing.lg },
  previewHeader: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 },
  avatar: { width: 48, height: 48, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  previewName: { fontSize: 17, fontWeight: "800", color: colors.text },
  previewSubject: { fontSize: 12, color: colors.primary, fontWeight: "600", marginTop: 2 },
  previewDesc: { fontSize: 13, color: colors.muted, lineHeight: 18, marginBottom: 12 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border },
  metaText: { fontSize: 11, color: colors.muted, fontWeight: "500" },
  dot: { color: colors.muted, marginHorizontal: 2 },
});
