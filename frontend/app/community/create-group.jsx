import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  Pressable,
  Switch,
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
import groupService from "../../services/groupService";

const SUBJECTS = [
  "Computer Science",
  "Mathematics",
  "Artificial Intelligence",
  "Biology",
  "Competitive Exams",
  "Physics",
  "General Studies",
];

export default function CreateGroupScreen() {
  const router = useRouter();
  const { horizontalPadding, centeredContainer, scale } = useResponsive();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [subject, setSubject] = useState(SUBJECTS[0]);
  const [isPublic, setIsPublic] = useState(true);
  const [maxMembers, setMaxMembers] = useState("50");
  const [loading, setLoading] = useState(false);
  const [createdGroup, setCreatedGroup] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleCreate = async () => {
    if (!name.trim()) {
      Alert.alert("Missing Name", "Please enter a study group name.");
      return;
    }
    setLoading(true);
    try {
      const newGroup = await groupService.createGroup({
        name: name.trim(),
        description: description.trim(),
        subject,
        category: subject,
        isPublic,
        maxMembers: parseInt(maxMembers, 10) || 50,
      });
      setCreatedGroup(newGroup);
    } catch (err) {
      Alert.alert("Error", "Could not create group. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const copyCode = async () => {
    if (createdGroup?.inviteCode) {
      await Clipboard.setStringAsync(createdGroup.inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (createdGroup) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={[styles.successContainer, { paddingHorizontal: horizontalPadding }, centeredContainer]}>
          <View style={styles.successIconBox}>
            <FontAwesome5 name="check" size={32} color="#fff" />
          </View>

          <Text style={[styles.successTitle, { fontSize: scale(22) }]}>Group Created Successfully!</Text>
          <Text style={styles.successSub}>
            Your group "{createdGroup.name}" is ready. Share the invite code below with your study buddies.
          </Text>

          <View style={styles.codeCard}>
            <Text style={styles.codeLabel}>GROUP INVITE CODE</Text>
            <Text style={styles.codeText}>{createdGroup.inviteCode}</Text>
            <Pressable onPress={copyCode} style={styles.copyBtn}>
              <FontAwesome5 name={copied ? "check" : "copy"} size={14} color={colors.primary} />
              <Text style={styles.copyBtnText}>{copied ? "Copied!" : "Copy Code"}</Text>
            </Pressable>
          </View>

          <CustomButton
            title="Go to Group Details"
            onPress={() =>
              router.replace({
                pathname: "/community/group-details",
                params: { id: createdGroup.id || createdGroup._id },
              })
            }
            style={{ marginTop: 20 }}
          />

          <Pressable
            onPress={() => router.replace("/community/study-groups")}
            style={styles.backLink}
          >
            <Text style={styles.backLinkText}>Return to Groups Dashboard</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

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
          eyebrow="New Community"
          title="Create Study Group"
          description="Form a group and study smarter with peers."
          showBack
        />

        <View style={styles.form}>
          {/* Group Name */}
          <View style={styles.field}>
            <Text style={styles.label}>Group Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Stanford Algorithms Club"
              placeholderTextColor={colors.muted}
              value={name}
              onChangeText={setName}
            />
          </View>

          {/* Description */}
          <View style={styles.field}>
            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="What topics will your group focus on?"
              placeholderTextColor={colors.muted}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
            />
          </View>

          {/* Subject Selection */}
          <View style={styles.field}>
            <Text style={styles.label}>Subject / Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.subjectRow}>
              {SUBJECTS.map((sub) => {
                const active = subject === sub;
                return (
                  <Pressable
                    key={sub}
                    onPress={() => setSubject(sub)}
                    style={[styles.subjectChip, active && styles.subjectChipActive]}
                  >
                    <Text style={[styles.subjectChipText, active && styles.subjectChipTextActive]}>
                      {sub}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Public / Private Toggle */}
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.switchTitle}>
                {isPublic ? "Public Group" : "Private Group"}
              </Text>
              <Text style={styles.switchDesc}>
                {isPublic
                  ? "Anyone can discover and join from the dashboard."
                  : "Members can only join via unique invite code."}
              </Text>
            </View>
            <Switch
              value={isPublic}
              onValueChange={setIsPublic}
              trackColor={{ false: colors.border, true: colors.primaryLight }}
              thumbColor={isPublic ? colors.primary : colors.muted}
            />
          </View>

          {/* Max Members */}
          <View style={styles.field}>
            <Text style={styles.label}>Maximum Members Limit</Text>
            <TextInput
              style={styles.input}
              placeholder="50"
              placeholderTextColor={colors.muted}
              value={maxMembers}
              onChangeText={setMaxMembers}
              keyboardType="numeric"
            />
          </View>

          <CustomButton
            title="Create Study Group"
            onPress={handleCreate}
            loading={loading}
            style={{ marginTop: 10 }}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { paddingVertical: spacing.md },
  form: { gap: 14 },
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: "700", color: colors.text },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    height: 46,
    color: colors.text,
    fontSize: 14,
  },
  textArea: { height: 80, paddingTop: 10, textAlignVertical: "top" },
  subjectRow: { flexDirection: "row", paddingVertical: 4 },
  subjectChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 8,
  },
  subjectChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  subjectChipText: { fontSize: 12, color: colors.muted, fontWeight: "600" },
  subjectChipTextActive: { color: "#fff" },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  switchTitle: { fontSize: 14, fontWeight: "700", color: colors.text },
  switchDesc: { fontSize: 11, color: colors.muted, marginTop: 2 },
  successContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
  },
  successIconBox: {
    width: 68,
    height: 68,
    borderRadius: radius.full,
    backgroundColor: colors.success,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  successTitle: { fontWeight: "800", color: colors.text, textAlign: "center" },
  successSub: {
    color: colors.muted,
    fontSize: 13,
    textAlign: "center",
    marginTop: 8,
    lineHeight: 19,
    paddingHorizontal: 20,
  },
  codeCard: {
    width: "100%",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: "center",
    marginTop: 24,
    gap: 8,
  },
  codeLabel: { fontSize: 10, fontWeight: "800", letterSpacing: 1.2, color: colors.muted },
  codeText: { fontSize: 26, fontWeight: "900", color: colors.primary, letterSpacing: 2 },
  copyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.full,
    marginTop: 4,
  },
  copyBtnText: { color: colors.primary, fontSize: 12, fontWeight: "700" },
  backLink: { marginTop: 16, padding: 8 },
  backLinkText: { color: colors.muted, fontSize: 13, fontWeight: "600" },
});
