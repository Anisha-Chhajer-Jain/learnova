import { StyleSheet, Text, View } from "react-native";
import colors from "../theme/colors";

export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.eyebrow}>CAMPUSMATE</Text>
      <Text style={styles.title}>Plan Smarter.{"\n"}Learn Better.</Text>
      <Text style={styles.description}>
        Your student workspace is getting ready.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 28 },
  eyebrow: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.8,
  },
  title: {
    color: colors.text,
    fontSize: 34,
    fontWeight: "800",
    lineHeight: 41,
    marginTop: 12,
  },
  description: { color: colors.muted, fontSize: 16, marginTop: 12 },
});
