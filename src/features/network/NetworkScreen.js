import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Network from "expo-network";
import api from "../../services/api";
import colors from "../../theme/colors";

export default function NetworkScreen() {
  const [network, setNetwork] = useState(null);
  const [apiStatus, setApiStatus] = useState("unknown");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");

  const refreshNetwork = useCallback(async () => {
    setError("");
    try {
      const state = await Network.getNetworkStateAsync();
      setNetwork(state);
      if (!state.isConnected || state.isInternetReachable === false) {
        setApiStatus("offline");
        return;
      }

      setChecking(true);
      try {
        await api.get("/health");
        setApiStatus("available");
      } catch {
        setApiStatus("unavailable");
      } finally {
        setChecking(false);
      }
    } catch (networkError) {
      setError(networkError.message || "Could not read the network state.");
    }
  }, []);

  useEffect(() => {
    refreshNetwork();
    const subscription = Network.addNetworkStateListener((state) => {
      setNetwork(state);
      if (!state.isConnected || state.isInternetReachable === false) {
        setApiStatus("offline");
      } else {
        refreshNetwork();
      }
    });
    return () => subscription.remove();
  }, [refreshNetwork]);

  const isOnline = network?.isConnected && network?.isInternetReachable !== false;
  const connectionText = network
    ? isOnline ? "Internet connection available" : "No internet connection"
    : "Checking connection...";
  const apiText = {
    available: "UniFlow server is reachable",
    unavailable: "UniFlow server is not responding",
    offline: "Offline — API requests are paused",
    unknown: "Server status has not been checked",
  }[apiStatus];

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.title}>Connection status</Text>
        <Text style={styles.description}>UniFlow checks connectivity before making a server request and keeps saved lists available offline.</Text>
        <View style={styles.card}>
          <View style={[styles.statusDot, isOnline ? styles.online : styles.offline]} />
          <View style={styles.copy}>
            <Text style={styles.statusTitle}>{connectionText}</Text>
            <Text style={styles.detail}>Connection type · {network?.type || "Unknown"}</Text>
            <Text style={styles.detail}>Internet reachability · {network?.isInternetReachable == null ? "Unknown" : network.isInternetReachable ? "Yes" : "No"}</Text>
          </View>
        </View>
        <View style={styles.card}>
          <View style={[styles.statusDot, apiStatus === "available" ? styles.online : styles.offline]} />
          <View style={styles.copy}>
            <Text style={styles.statusTitle}>{checking ? "Checking UniFlow server..." : apiText}</Text>
            <Text style={styles.detail}>API requests need both internet and the configured backend.</Text>
          </View>
        </View>
        {checking ? <ActivityIndicator color={colors.primary} style={styles.spinner} /> : null}
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        <Pressable accessibilityRole="button" disabled={checking} onPress={refreshNetwork} style={styles.button}>
          <Text style={styles.buttonText}>{checking ? "Checking..." : "Retry connection"}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { padding: 22 },
  title: { color: colors.text, fontSize: 23, fontWeight: "800" },
  description: { color: colors.muted, fontSize: 12, lineHeight: 19, marginTop: 7, marginBottom: 18 },
  card: { flexDirection: "row", alignItems: "flex-start", gap: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 15, backgroundColor: colors.surface, padding: 15, marginBottom: 10 },
  statusDot: { width: 10, height: 10, borderRadius: 6, marginTop: 4 },
  online: { backgroundColor: colors.success },
  offline: { backgroundColor: colors.danger },
  copy: { flex: 1 },
  statusTitle: { color: colors.text, fontSize: 13, fontWeight: "800" },
  detail: { color: colors.muted, fontSize: 11, lineHeight: 17, marginTop: 4 },
  spinner: { marginTop: 10 },
  error: { color: colors.danger, backgroundColor: "#fff1f3", borderRadius: 11, padding: 11, marginTop: 12, fontSize: 12 },
  button: { minHeight: 48, borderRadius: 13, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", marginTop: 14 },
  buttonText: { color: "#fff", fontSize: 13, fontWeight: "800" },
});
