// // AuthScreen – shared UI for login, register and forgot-password
// import React, { useState } from "react";
// import { View, Text, Switch, ActivityIndicator, StyleSheet, Alert, ScrollView, KeyboardAvoidingView, Platform } from "react-native";
// import { useAuth } from "../../context/AuthContext";
// import useResponsive from "../../hooks/useResponsive";
// import { getApiErrorMessage } from "../../services/api";
// import { useRouter } from "expo-router";
// import colors from "../../constants/theme";
// import CustomButton from "../../src/components/CustomButton";
// import CustomInput from "../../src/components/CustomInput";

// export default function AuthScreen({ mode }) {
//   const isLogin = mode === "login";
//   const isRegister = mode === "register";
//   const isForgot = mode === "forgot";

//   const { signIn, register } = useAuth();
//   const router = useRouter();
//   const { horizontalPadding, isWide } = useResponsive();

//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [name, setName] = useState("");
//   const [loading, setLoading] = useState(false);
//   const [rememberMe, setRememberMe] = useState(false);

//   const handleSubmit = async () => {
//     if (!email) return Alert.alert("Error", "Please enter an email");
//     if (isRegister && !name) return Alert.alert("Error", "Please enter a name");
//     if (!password) return Alert.alert("Error", "Please enter a password");
//     setLoading(true);
//     try {
//       if (isLogin) {
//         await signIn(email, password);
//         // Remember‑me could be persisted via SecureStore here
//         router.replace("/home");
//       } else if (isRegister) {
//         await register(name, email, password);
//         router.replace("/home");
//       } else if (isForgot) {
//         Alert.alert("Info", "Password‑reset flow is not implemented on the backend.");
//       }
//     } catch (e) {
//       const message = getApiErrorMessage(e, "Authentication failed. Please try again.");
//       console.warn("Auth error:", message);
//       Alert.alert("Authentication failed", message);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const goToRegister = () => router.push("/auth/register");
//   const goToLogin = () => router.push("/auth/login");
//   const goToForgot = () => router.push("/auth/forgot");

//   return (
//     <KeyboardAvoidingView
//       style={styles.safeArea}
//       behavior={Platform.OS === "ios" ? "padding" : undefined}
//     >
//       <ScrollView
//         contentContainerStyle={[styles.container, { paddingHorizontal: horizontalPadding }]}
//         keyboardShouldPersistTaps="handled"
//       >
//         <View style={[styles.formCard, isWide && styles.formCardWide]}>
//           <Text style={styles.title}>{isLogin ? "Login" : isRegister ? "Register" : "Forgot Password"}</Text>
//           {isRegister && (
//             <CustomInput
//               label="Full name"
//               placeholder="Full name"
//               value={name}
//               onChangeText={setName}
//               autoCapitalize="words"
//             />
//           )}
//           <CustomInput
//             label="Email"
//             placeholder="Email"
//             value={email}
//             onChangeText={setEmail}
//             keyboardType="email-address"
//             autoCapitalize="none"
//           />
//           {!isForgot && (
//             <CustomInput
//               label="Password"
//               placeholder="Password"
//               value={password}
//               onChangeText={setPassword}
//               secureTextEntry
//             />
//           )}
//           {isLogin && (
//             <View style={styles.rememberRow}>
//               <Text style={styles.rememberLabel}>Remember me</Text>
//               <Switch value={rememberMe} onValueChange={setRememberMe} />
//             </View>
//           )}
//           {loading ? (
//             <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 20 }} />
//           ) : (
//             <CustomButton title={isLogin ? "Sign In" : isRegister ? "Create Account" : "Reset Password"} onPress={handleSubmit} />
//           )}
//           {isLogin && (
//             <View style={styles.linkRow}>
//               <Text style={styles.link} onPress={goToForgot}>Forgot password?</Text>
//               <Text style={styles.link} onPress={goToRegister}>Register</Text>
//             </View>
//           )}
//           {isRegister && (
//             <Text style={styles.link} onPress={goToLogin}>Already have an account? Sign in</Text>
//           )}
//         </View>
//       </ScrollView>
//     </KeyboardAvoidingView>
//   );
// }

// const styles = StyleSheet.create({
//   safeArea: { flex: 1, backgroundColor: colors.background },
//   container: { flexGrow: 1, justifyContent: "center", alignItems: "center", paddingVertical: 24 },
//   formCard: { width: "100%", maxWidth: 420, alignItems: "center" },
//   formCardWide: {
//     backgroundColor: colors.surface,
//     borderRadius: 20,
//     borderWidth: 1,
//     borderColor: colors.border,
//     padding: 28,
//   },
//   title: { fontSize: 24, fontWeight: "bold", marginBottom: 24, color: colors.text },
//   linkRow: { flexDirection: "row", marginTop: 12, gap: 16 },
//   link: { color: colors.primary, fontSize: 14 },
//   rememberRow: { flexDirection: "row", alignItems: "center", marginTop: 12 },
//   rememberLabel: { marginRight: 8, color: colors.text },
// });

// AuthScreen – Learnova login, register and forgot-password
import React, { useState } from "react";
import {
  View,
  Text,
  Switch,
  ActivityIndicator,
  StyleSheet,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  TextInput,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import useResponsive from "../../hooks/useResponsive";
import { getApiErrorMessage } from "../../services/api";
import themeColors from "../../constants/theme";

// Theme colours, with study-planner defaults if a key is missing from the theme.
const c = {
  primary: "#3D3BC6",
  primaryDark: "#2B2A9A",
  background: "#F3F5FB",
  surface: "#FFFFFF",
  border: "#DDE1EE",
  text: "#1B1D3A",
  muted: "#6B7090",
  danger: "#D64545",
  highlighter: "#FFD84D",
  mint: "#2BB594",
  ...(themeColors || {}),
};

const COPY = {
  login: {
    title: "Welcome back",
    subtitle: "Pick up where you left off and see what's due this week.",
    button: "Sign in",
  },
  register: {
    title: "Create your account",
    subtitle: "Plan your classes, deadlines and revision in one place.",
    button: "Create account",
  },
  forgot: {
    title: "Reset your password",
    subtitle: "Enter your email and we'll send you a reset link.",
    button: "Send reset link",
  },
};

// Put your splash image here (adjust the path to where the file lives in your project).
const HERO_IMAGE = require("../../assets/splash.png");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* ---------- Hero ---------- */
function Hero({ title, subtitle, horizontalPadding }) {
  return (
    <View style={[styles.hero, { paddingHorizontal: horizontalPadding }]}>
      <View style={styles.heroInner}>
        <Text style={styles.brandText}>Learnova</Text>
        <Image source={HERO_IMAGE} style={styles.heroImage} resizeMode="cover" />
        <Text style={styles.heroTitle}>{title}</Text>
        <Text style={styles.heroSubtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

/* ---------- Input field with icon, focus state, error text ---------- */
function Field({ label, icon, error, secure, ...inputProps }) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);

  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View
        style={[
          styles.fieldBox,
          focused && styles.fieldBoxFocused,
          !!error && styles.fieldBoxError,
        ]}
      >
        <Ionicons
          name={icon}
          size={18}
          color={error ? c.danger : focused ? c.primary : c.muted}
          style={styles.fieldIcon}
        />
        <TextInput
          {...inputProps}
          style={styles.fieldInput}
          placeholderTextColor="#A3A7C0"
          secureTextEntry={secure && hidden}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={label}
        />
        {secure && (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={hidden ? "Show password" : "Hide password"}
          >
            <Ionicons name={hidden ? "eye-outline" : "eye-off-outline"} size={20} color={c.muted} />
          </Pressable>
        )}
      </View>
      {!!error && <Text style={styles.fieldError}>{error}</Text>}
    </View>
  );
}

export default function AuthScreen({ mode }) {
  const isLogin = mode === "login";
  const isRegister = mode === "register";
  const isForgot = mode === "forgot";
  const copy = COPY[mode] || COPY.login;

  const { signIn, register } = useAuth();
  const router = useRouter();
  const { horizontalPadding, isWide } = useResponsive();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState({});

  const clearError = (key) => setErrors((prev) => ({ ...prev, [key]: undefined }));

  const validate = () => {
    const next = {};
    if (isRegister && !name.trim()) next.name = "Enter your name";
    if (!email.trim()) next.email = "Enter your email";
    else if (!EMAIL_RE.test(email.trim())) next.email = "Enter a valid email address";
    if (!isForgot) {
      if (!password) next.password = "Enter your password";
      else if (isRegister && password.length < 6) next.password = "Use at least 6 characters";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async () => {
    if (loading || !validate()) return;
    setLoading(true);
    try {
      if (isLogin) {
        await signIn(email.trim(), password);
        // Remember-me could be persisted via SecureStore here
        router.replace("/home");
      } else if (isRegister) {
        await register(name.trim(), email.trim(), password);
        router.replace("/home");
      } else if (isForgot) {
        Alert.alert("Info", "Password-reset flow is not implemented on the backend.");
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
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Hero
          title={copy.title}
          subtitle={copy.subtitle}
          horizontalPadding={horizontalPadding}
        />

        <View style={[styles.body, { paddingHorizontal: horizontalPadding }]}>
          <View style={[styles.formCard, isWide && styles.formCardWide]}>
            {isRegister && (
              <Field
                label="Full name"
                icon="person-outline"
                placeholder="Your name"
                value={name}
                onChangeText={(t) => {
                  setName(t);
                  clearError("name");
                }}
                autoCapitalize="words"
                error={errors.name}
              />
            )}

            <Field
              label="Email"
              icon="mail-outline"
              placeholder="you@example.com"
              value={email}
              onChangeText={(t) => {
                setEmail(t);
                clearError("email");
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              error={errors.email}
            />

            {!isForgot && (
              <Field
                label="Password"
                icon="lock-closed-outline"
                placeholder={isRegister ? "At least 6 characters" : "Your password"}
                value={password}
                onChangeText={(t) => {
                  setPassword(t);
                  clearError("password");
                }}
                secure
                autoCapitalize="none"
                error={errors.password}
              />
            )}

            {isLogin && (
              <View style={styles.optionsRow}>
                <View style={styles.rememberRow}>
                  <Switch
                    value={rememberMe}
                    onValueChange={setRememberMe}
                    trackColor={{ false: c.border, true: c.primary }}
                    thumbColor="#FFFFFF"
                    style={styles.switch}
                  />
                  <Text style={styles.rememberLabel}>Remember me</Text>
                </View>
                <Pressable onPress={goToForgot} hitSlop={8}>
                  <Text style={styles.link}>Forgot password?</Text>
                </Pressable>
              </View>
            )}

            <Pressable
              onPress={handleSubmit}
              disabled={loading}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.button,
                pressed && styles.buttonPressed,
                loading && styles.buttonLoading,
              ]}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.buttonText}>{copy.button}</Text>
              )}
            </Pressable>
          </View>

          <View style={styles.footerRow}>
            {isLogin && (
              <>
                <Text style={styles.footerText}>New here?</Text>
                <Pressable onPress={goToRegister} hitSlop={8}>
                  <Text style={styles.footerLink}>Create an account</Text>
                </Pressable>
              </>
            )}
            {isRegister && (
              <>
                <Text style={styles.footerText}>Already have an account?</Text>
                <Pressable onPress={goToLogin} hitSlop={8}>
                  <Text style={styles.footerLink}>Sign in</Text>
                </Pressable>
              </>
            )}
            {isForgot && (
              <Pressable onPress={goToLogin} hitSlop={8} style={styles.backRow}>
                <Ionicons name="arrow-back" size={16} color={c.primary} />
                <Text style={styles.footerLink}>Back to sign in</Text>
              </Pressable>
            )}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: c.background },
  container: { flexGrow: 1, paddingBottom: 32 },

  /* Hero */
  hero: {
    backgroundColor: c.primary,
    paddingTop: Platform.OS === "ios" ? 72 : 56,
    paddingBottom: 64,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
  },
  heroInner: { width: "100%", maxWidth: 420, alignSelf: "center" },
  brandText: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: 0.3,
    textAlign: "center",
  },
  heroImage: {
    width: 96,
    height: 96,
    borderRadius: 24,
    alignSelf: "center",
    marginVertical: 16,
    overflow: "hidden",
  },

  heroTitle: { color: "#FFFFFF", fontSize: 28, fontWeight: "800", lineHeight: 34, textAlign: "center" },
  heroSubtitle: {
    color: "rgba(255,255,255,0.82)",
    fontSize: 15,
    lineHeight: 22,
    marginTop: 8,
    textAlign: "center",
    alignSelf: "center",
    maxWidth: 340,
  },

  /* Form */
  body: { marginTop: -40, alignItems: "center" },
  formCard: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: c.surface,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: c.border,
    ...Platform.select({
      ios: {
        shadowColor: "#1B1D3A",
        shadowOpacity: 0.1,
        shadowRadius: 24,
        shadowOffset: { width: 0, height: 10 },
      },
      android: { elevation: 6 },
      default: {},
    }),
  },
  formCardWide: { padding: 28 },

  fieldWrap: { marginBottom: 16 },
  fieldLabel: { fontSize: 13, fontWeight: "600", color: c.text, marginBottom: 6 },
  fieldBox: {
    flexDirection: "row",
    alignItems: "center",
    height: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: c.border,
    backgroundColor: "#F8F9FD",
    paddingHorizontal: 14,
  },
  fieldBoxFocused: { borderColor: c.primary, backgroundColor: "#FFFFFF" },
  fieldBoxError: { borderColor: c.danger, backgroundColor: "#FFF7F7" },
  fieldIcon: { marginRight: 10 },
  fieldInput: {
    flex: 1,
    fontSize: 16,
    color: c.text,
    height: "100%",
    ...Platform.select({ web: { outlineStyle: "none" }, default: {} }),
  },
  fieldError: { color: c.danger, fontSize: 12, marginTop: 5 },

  optionsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
    marginTop: -2,
  },
  rememberRow: { flexDirection: "row", alignItems: "center" },
  switch: { transform: [{ scale: 0.85 }], marginLeft: -4 },
  rememberLabel: { color: c.muted, fontSize: 14, marginLeft: 2 },
  link: { color: c.primary, fontSize: 14, fontWeight: "600" },

  button: {
    height: 54,
    borderRadius: 16,
    backgroundColor: c.primary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  buttonPressed: { backgroundColor: c.primaryDark, transform: [{ scale: 0.99 }] },
  buttonLoading: { opacity: 0.8 },
  buttonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },

  /* Footer */
  footerRow: { flexDirection: "row", alignItems: "center", marginTop: 22, gap: 6 },
  footerText: { color: c.muted, fontSize: 14 },
  footerLink: { color: c.primary, fontSize: 14, fontWeight: "700" },
  backRow: { flexDirection: "row", alignItems: "center", gap: 6 },
});