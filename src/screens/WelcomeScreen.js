import { Image, StyleSheet, Text, View } from "react-native";
import { useAuth } from "../context/AuthContext";
import ActionButton from "../components/ActionButton";
import colors from "../theme/colors";

export default function WelcomeScreen({ navigation }) {
  const { completeOnboarding } = useAuth();

  async function continueToLogin() {
    await completeOnboarding();
    navigation.replace("Login");
  }

  return (
    <View style={styles.container}>
      <View style={styles.art}>
        <Image
          source={require("../assets/logo.png")}
          style={styles.logoImage}
          resizeMode="contain"
        />
      </View>
      <Text style={styles.kicker}>YOUR STUDENT COMPANION</Text>
      <Text style={styles.title}>Plan Smarter.{"\n"}Study Better. Stay Ahead.</Text>
      <Text style={styles.body}>
        Bring your classes, study plans, assignments and notes together in one
        calm, focused space.
      </Text>
      <ActionButton title="Get started" onPress={continueToLogin} />
      <Text style={styles.footnote}>A little more focus, every day.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 28,
    backgroundColor: colors.background,
  },
  art: {
    width: 96,
    height: 96,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
    backgroundColor: "#f8f7f3",
    marginBottom: 36,
    shadowColor: colors.primary,
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 4,
    overflow: "hidden",
  },
  logoImage: {
    width: "100%",
    height: "100%",
  },
  kicker: { color: colors.primary, fontSize: 11, fontWeight: "800", letterSpacing: 1.7 },
  title: { color: colors.text, fontSize: 38, fontWeight: "800", lineHeight: 46, marginTop: 12 },
  body: { color: colors.muted, fontSize: 16, lineHeight: 24, marginTop: 14, marginBottom: 32 },
  footnote: { color: colors.muted, fontSize: 12, marginTop: 20, textAlign: "center" },
});
