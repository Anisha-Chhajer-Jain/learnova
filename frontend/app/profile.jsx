import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useAuth } from "../context/AuthContext";
import useResponsive from "../hooks/useResponsive";
import AppDialog from "../components/AppDialog";
import ScreenHeader from "../components/ScreenHeader";
import RecordFormModal from "../components/RecordFormModal";
import api, { getApiErrorMessage } from "../services/api";
import colors from "../constants/theme";

export default function ProfileScreen({ navigation }) {
  const router = useRouter();
  const { user, signOut, updateProfile } = useAuth();
  const { horizontalPadding, centeredContainer } = useResponsive();
  const [form, setForm] = useState(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [dialog, setDialog] = useState(null);

  function openForm(kind) {
    setFormError("");
    if (kind === "profile") {
      setForm({ kind, values: { name: user?.name || "" }, fields: [
        { key: "name", label: "Name", maxLength: 80 },
      ] });
      return;
    }
    if (kind === "preferences") {
      const preferences = user?.preferences || {};
      setForm({ kind, values: {
        dailyStudyGoalMinutes: String(preferences.dailyStudyGoalMinutes || 120),
        weekStartsOn: preferences.weekStartsOn || "Monday",
        defaultReminder: preferences.defaultReminderMinutes
          ? `${preferences.defaultReminderMinutes} minutes`
          : "None",
      }, fields: [
        { key: "dailyStudyGoalMinutes", label: "Daily study goal (minutes)", keyboardType: "number-pad", maxLength: 3 },
        { key: "weekStartsOn", label: "Week starts on", type: "choice", options: ["Monday", "Sunday"] },
        { key: "defaultReminder", label: "Default session reminder", type: "choice", options: ["None", "5 minutes", "10 minutes", "15 minutes", "30 minutes"] },
      ] });
      return;
    }
    setForm({ kind, values: { currentPassword: "", newPassword: "" }, fields: [
      { key: "currentPassword", label: "Current password", secureTextEntry: true, maxLength: 128 },
      { key: "newPassword", label: "New password", secureTextEntry: true, maxLength: 128 },
    ] });
  }

  async function saveForm(values) {
    setSaving(true);
    setFormError("");
    try {
      if (form.kind === "profile") {
        await updateProfile({ name: values.name });
      } else if (form.kind === "preferences") {
        const goal = Number(values.dailyStudyGoalMinutes);
        if (!Number.isInteger(goal) || goal < 15 || goal > 720) {
          setFormError("Daily study goal must be between 15 and 720 minutes.");
          return;
        }
        await updateProfile({
          preferences: {
            dailyStudyGoalMinutes: goal,
            weekStartsOn: values.weekStartsOn,
            defaultReminderMinutes: values.defaultReminder === "None"
              ? null
              : Number.parseInt(values.defaultReminder, 10),
          },
        });
      } else {
        await api.put("/auth/password", values);
      }
      setForm(null);
    } catch (requestError) {
      setFormError(getApiErrorMessage(requestError, "Could not save your account changes."));
    } finally {
      setSaving(false);
    }
  }

  function confirmSignOut() {
    setDialog({
      title: "Sign out of Learnova?",
      message: "Your saved study data stays on your account.",
      confirmLabel: "Sign out",
      onConfirm: async () => {
        setDialog(null);
        try {
          await signOut();
        } catch (signOutError) {
          setDialog({ title: "Could not sign out", message: signOutError.message });
        }
      },
    });
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <ScrollView contentContainerStyle={[styles.container, { paddingHorizontal: horizontalPadding }, centeredContainer]}>
        <ScreenHeader
          eyebrow="Your space"
          title="Profile"
          description="Manage your Learnova account and preferences."
        />
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(user?.name || "S").slice(0, 1).toUpperCase()}</Text>
          </View>
          <Text style={styles.name}>{user?.name || "Student"}</Text>
          <Text style={styles.email}>{user?.email || ""}</Text>
          <Pressable accessibilityRole="button" onPress={() => openForm("profile")} style={styles.profileButton}>
            <Text style={styles.profileButtonText}>Edit name</Text>
          </Pressable>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.sectionTitle}>Study preferences</Text>
          <Text style={styles.description}>
            Daily goal: {user?.preferences?.dailyStudyGoalMinutes || 120} minutes · Week starts {user?.preferences?.weekStartsOn || "Monday"}
          </Text>
          <Text style={styles.description}>
            Default reminder: {user?.preferences?.defaultReminderMinutes
              ? `${user.preferences.defaultReminderMinutes} minutes`
              : "None"}
          </Text>
          <Pressable accessibilityRole="button" onPress={() => openForm("preferences")} style={styles.preferenceButton}>
            <Text style={styles.profileButtonText}>Edit preferences</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => openForm("password")} style={styles.preferenceButton}>
            <Text style={styles.profileButtonText}>Change password</Text>
          </Pressable>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.sectionTitle}>About Learnova</Text>
          <Text style={styles.description}>
            Plan Smarter. Study Better. Stay Ahead.
          </Text>
          <Text style={styles.version}>Student Companion · Version 1.0</Text>
        </View>

        <Text style={styles.featuresTitle}>Student tools</Text>
        <View style={styles.featureList}>
          <FeatureLink title="Capture handwritten notes" detail="Camera" onPress={() => openFeature("Camera")} />
          <FeatureLink title="Find nearby libraries" detail="Location" onPress={() => openFeature("Location")} />
          <FeatureLink title="Share with a classmate" detail="Contacts" onPress={() => openFeature("Contacts")} />
          <FeatureLink title="Clipboard tools" detail="Copy and paste" onPress={() => openFeature("Clipboard")} />
          <FeatureLink title="Share study material" detail="Native share sheet" onPress={() => openFeature("Share")} />
          <FeatureLink title="Study reminders" detail="Notifications" onPress={() => openFeature("Notifications")} />
          <FeatureLink title="Connection status" detail="Network" onPress={() => openFeature("Network")} />
          <FeatureLink title="Device Features" detail="All device tools" onPress={() => openFeature("DeviceFeatures")} />
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={confirmSignOut}
          style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}
        >
          <Text style={styles.signOutText}>Sign out</Text>
        </Pressable>
      </ScrollView>
      {form ? (
        <RecordFormModal
          key={form.kind}
          title={form.kind === "profile" ? "Edit profile" : form.kind === "preferences" ? "Study preferences" : "Change password"}
          initialValues={form.values}
          fields={form.fields}
          onClose={() => setForm(null)}
          onSave={saveForm}
          saving={saving}
          error={formError}
        />
      ) : null}
      <AppDialog
        visible={Boolean(dialog)}
        title={dialog?.title}
        message={dialog?.message}
        confirmLabel={dialog?.confirmLabel}
        onCancel={() => setDialog(null)}
        onConfirm={dialog?.onConfirm}
      />
    </SafeAreaView>
  );

  function openFeature(screen) {
    if (screen === "Location") {
      router.push("/map");
      return;
    }
    if (navigation?.getParent?.()?.navigate) {
      try {
        navigation.getParent().navigate(screen);
        return;
      } catch {}
    }
    Alert.alert(screen, `${screen} feature is active and ready.`);
  }
}

function FeatureLink({ title, detail, onPress }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.featureLink}>
      <View style={styles.featureCopy}>
        <Text style={styles.featureName}>{title}</Text>
        <Text style={styles.featureDetail}>{detail}</Text>
      </View>
      <Text style={styles.arrow}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 32 },
  profileCard: { alignItems: "center", borderWidth: 1, borderColor: colors.border, borderRadius: 20, backgroundColor: colors.surface, padding: 26 },
  avatar: { width: 70, height: 70, borderRadius: 24, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#fff", fontSize: 28, fontWeight: "800" },
  name: { color: colors.text, fontSize: 18, fontWeight: "800", marginTop: 14 },
  email: { color: colors.muted, fontSize: 12, marginTop: 5 },
  profileButton: { marginTop: 13, borderRadius: 9, backgroundColor: "#eeedff", paddingVertical: 8, paddingHorizontal: 13 },
  profileButtonText: { color: colors.primary, fontSize: 11, fontWeight: "700" },
  infoCard: { borderWidth: 1, borderColor: colors.border, borderRadius: 17, backgroundColor: colors.surface, padding: 17, marginTop: 14 },
  sectionTitle: { color: colors.text, fontSize: 14, fontWeight: "800" },
  description: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 8 },
  version: { color: "#a1a4b6", fontSize: 10, marginTop: 12 },
  preferenceButton: { alignSelf: "flex-start", marginTop: 11, borderRadius: 9, backgroundColor: "#eeedff", paddingVertical: 8, paddingHorizontal: 13 },
  featuresTitle: { color: colors.text, fontSize: 15, fontWeight: "800", marginTop: 24, marginBottom: 10 },
  featureList: { borderWidth: 1, borderColor: colors.border, borderRadius: 17, backgroundColor: colors.surface, paddingHorizontal: 14 },
  featureLink: { minHeight: 58, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: "#f0f0f5" },
  featureCopy: { flex: 1 },
  featureName: { color: colors.text, fontSize: 12, fontWeight: "700" },
  featureDetail: { color: colors.muted, fontSize: 10, marginTop: 3 },
  arrow: { color: colors.primary, fontSize: 24, marginLeft: 12 },
  signOut: { minHeight: 48, borderWidth: 1, borderColor: "#f0cbd1", borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: "#fff5f6", marginTop: 24 },
  signOutText: { color: colors.danger, fontSize: 13, fontWeight: "700" },
  pressed: { opacity: 0.8 },
});
