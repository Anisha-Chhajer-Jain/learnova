import { useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import { getApiErrorMessage } from "../services/api";
import ActionButton from "../components/ActionButton";
import colors from "../theme/colors";

export default function AuthScreen({ mode, navigation }) {
  const isRegister = mode === "register";
  const { signIn, register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError("");
    const normalizedEmail = email.trim();
    if (isRegister && name.trim().length < 2) {
      setError("Enter your name using at least 2 characters.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }

    setBusy(true);
    try {
      if (isRegister) await register(name, normalizedEmail, password);
      else await signIn(normalizedEmail, password);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "We couldn't complete that request."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandRow}>
          <Image
            source={require("../assets/logo.png")}
            style={styles.brandLogo}
            resizeMode="contain"
          />
          <Text style={styles.brand}>Learnova</Text>
        </View>
        <Text style={styles.title}>{isRegister ? "Create your account" : "Welcome back"}</Text>
        <Text style={styles.subtitle}>
          {isRegister
            ? "Start building a more organised study routine."
            : "Sign in to pick up where you left off."}
        </Text>

        <View style={styles.form}>
          {isRegister && (
            <Field
              label="Your name"
              value={name}
              onChangeText={setName}
              placeholder="Alex Student"
              autoComplete="name"
              textContentType="name"
            />
          )}
          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
          />
          <Field
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="At least 8 characters"
            secureTextEntry
            autoCapitalize="none"
            autoComplete={isRegister ? "new-password" : "current-password"}
            textContentType={isRegister ? "newPassword" : "password"}
            onSubmitEditing={submit}
          />
          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
          <ActionButton
            title={isRegister ? "Create account" : "Sign in"}
            onPress={submit}
            loading={busy}
          />
        </View>

        <Text style={styles.footer}>
          {isRegister ? "Already have an account?" : "New to UniFlow?"}{" "}
          <Text
            accessibilityRole="link"
            onPress={() => navigation.replace(isRegister ? "Login" : "Register")}
            style={styles.link}
          >
            {isRegister ? "Sign in" : "Create account"}
          </Text>
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, ...inputProps }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...inputProps}
        accessibilityLabel={label}
        placeholderTextColor="#a1a4b6"
        style={styles.input}
        returnKeyType={label === "Password" ? "go" : "next"}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: "center", padding: 24 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandLogo: { width: 34, height: 34, borderRadius: 8 },
  brand: { color: colors.primary, fontSize: 20, fontWeight: "800", letterSpacing: 0.5 },
  title: { color: colors.text, fontSize: 28, fontWeight: "800", marginTop: 26 },
  subtitle: { color: colors.muted, fontSize: 15, lineHeight: 22, marginTop: 8 },
  form: { gap: 18, marginTop: 32 },
  field: { gap: 8 },
  label: { color: colors.text, fontSize: 13, fontWeight: "700" },
  input: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 15,
    paddingHorizontal: 14,
  },
  error: {
    color: colors.danger,
    backgroundColor: "#fff0f2",
    borderRadius: 12,
    padding: 12,
    fontSize: 13,
    lineHeight: 19,
  },
  footer: { color: colors.muted, fontSize: 13, marginTop: 28, textAlign: "center" },
  link: { color: colors.primary, fontWeight: "700" },
});
