import { Alert, Pressable, SafeAreaView, StyleSheet, Text, View } from "react-native";
import { useAuth } from "../context/AuthContext";
import ScreenHeader from "../components/ScreenHeader";
import colors from "../theme/colors";

export default function ProfileScreen() {
  const { user, signOut } = useAuth();

  function confirmSignOut() {
    Alert.alert("Sign out of CampusMate?", "Your saved study data stays on your account.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign out",
        style: "destructive",
        onPress: () => signOut().catch((error) => {
          Alert.alert("Could not sign out", error.message);
        }),
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <ScreenHeader
          eyebrow="Your space"
          title="Profile"
          description="Manage your CampusMate account and preferences."
        />
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(user?.name || "S").slice(0, 1).toUpperCase()}</Text>
          </View>
          <Text style={styles.name}>{user?.name || "Student"}</Text>
          <Text style={styles.email}>{user?.email || ""}</Text>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.sectionTitle}>About CampusMate</Text>
          <Text style={styles.description}>
            Plan Smarter. Learn Better. Achieve More.
          </Text>
          <Text style={styles.version}>Student Companion · Version 1.0</Text>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={confirmSignOut}
          style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}
        >
          <Text style={styles.signOutText}>Sign out</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 16 },
  profileCard: { alignItems: "center", borderWidth: 1, borderColor: colors.border, borderRadius: 20, backgroundColor: colors.surface, padding: 26 },
  avatar: { width: 70, height: 70, borderRadius: 24, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#fff", fontSize: 28, fontWeight: "800" },
  name: { color: colors.text, fontSize: 18, fontWeight: "800", marginTop: 14 },
  email: { color: colors.muted, fontSize: 12, marginTop: 5 },
  infoCard: { borderWidth: 1, borderColor: colors.border, borderRadius: 17, backgroundColor: colors.surface, padding: 17, marginTop: 14 },
  sectionTitle: { color: colors.text, fontSize: 14, fontWeight: "800" },
  description: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 8 },
  version: { color: "#a1a4b6", fontSize: 10, marginTop: 12 },
  signOut: { minHeight: 48, borderWidth: 1, borderColor: "#f0cbd1", borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: "#fff5f6", marginTop: 24 },
  signOutText: { color: colors.danger, fontSize: 13, fontWeight: "700" },
  pressed: { opacity: 0.8 },
});
