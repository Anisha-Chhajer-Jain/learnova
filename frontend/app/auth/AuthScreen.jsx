// AuthScreen – shared UI for login, register and forgot-password
import React, { useState } from "react";
import { View, Text, Switch, ActivityIndicator, StyleSheet, Alert, ScrollView, KeyboardAvoidingView, Platform } from "react-native";
import { useAuth } from "../../context/AuthContext";
import useResponsive from "../../hooks/useResponsive";
import { getApiErrorMessage } from "../../services/api";
import { useRouter } from "expo-router";
import colors from "../../constants/theme";
import CustomButton from "../../src/components/CustomButton";
import CustomInput from "../../src/components/CustomInput";

export default function AuthScreen({ mode }) {
  const isLogin = mode === "login";
  const isRegister = mode === "register";
  const isForgot = mode === "forgot";

  const { signIn, register } = useAuth();
  const router = useRouter();
  const { horizontalPadding, isWide } = useResponsive();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const handleSubmit = async () => {
    if (!email) return Alert.alert("Error", "Please enter an email");
    if (isRegister && !name) return Alert.alert("Error", "Please enter a name");
    if (!password) return Alert.alert("Error", "Please enter a password");
    setLoading(true);
    try {
      if (isLogin) {
        await signIn(email, password);
        // Remember‑me could be persisted via SecureStore here
        router.replace("/home");
      } else if (isRegister) {
        await register(name, email, password);
        router.replace("/home");
      } else if (isForgot) {
        Alert.alert("Info", "Password‑reset flow is not implemented on the backend.");
      }
    } catch (e) {
      const message = getApiErrorMessage(e, "Authentication failed. Please try again.");
      console.warn("Auth error:", message);
      Alert.alert("Authentication failed", message);
    } finally {
      setLoading(false);
    }
  };

  const goToRegister = () => router.push("/auth/register");
  const goToLogin = () => router.push("/auth/login");
  const goToForgot = () => router.push("/auth/forgot");

  return (
    <KeyboardAvoidingView
      style={styles.safeArea}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[styles.container, { paddingHorizontal: horizontalPadding }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.formCard, isWide && styles.formCardWide]}>
          <Text style={styles.title}>{isLogin ? "Login" : isRegister ? "Register" : "Forgot Password"}</Text>
          {isRegister && (
            <CustomInput
              label="Full name"
              placeholder="Full name"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
            />
          )}
          <CustomInput
            label="Email"
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          {!isForgot && (
            <CustomInput
              label="Password"
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          )}
          {isLogin && (
            <View style={styles.rememberRow}>
              <Text style={styles.rememberLabel}>Remember me</Text>
              <Switch value={rememberMe} onValueChange={setRememberMe} />
            </View>
          )}
          {loading ? (
            <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 20 }} />
          ) : (
            <CustomButton title={isLogin ? "Sign In" : isRegister ? "Create Account" : "Reset Password"} onPress={handleSubmit} />
          )}
          {isLogin && (
            <View style={styles.linkRow}>
              <Text style={styles.link} onPress={goToForgot}>Forgot password?</Text>
              <Text style={styles.link} onPress={goToRegister}>Register</Text>
            </View>
          )}
          {isRegister && (
            <Text style={styles.link} onPress={goToLogin}>Already have an account? Sign in</Text>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { flexGrow: 1, justifyContent: "center", alignItems: "center", paddingVertical: 24 },
  formCard: { width: "100%", maxWidth: 420, alignItems: "center" },
  formCardWide: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 28,
  },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 24, color: colors.text },
  linkRow: { flexDirection: "row", marginTop: 12, gap: 16 },
  link: { color: colors.primary, fontSize: 14 },
  rememberRow: { flexDirection: "row", alignItems: "center", marginTop: 12 },
  rememberLabel: { marginRight: 8, color: colors.text },
});