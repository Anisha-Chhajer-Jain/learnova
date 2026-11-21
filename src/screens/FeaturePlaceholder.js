import { StyleSheet, Text, View } from "react-native";
import colors from "../theme/colors";

export default function FeaturePlaceholder({ title }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>
        This feature will be implemented in the next project phase.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 24 },
  title: { color: colors.text, fontSize: 24, fontWeight: "700" },
  description: { color: colors.muted, fontSize: 15, marginTop: 8 },
});
