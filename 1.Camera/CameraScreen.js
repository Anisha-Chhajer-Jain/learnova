import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as FileSystem from "expo-file-system/legacy";
import { useMedia } from "../src/context/MediaContext";
import colors from "../src/theme/colors";

export default function CameraScreen({ navigation }) {
  const cameraRef = useRef(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState("back");
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { setCapturedImage } = useMedia();

  async function capturePhoto() {
    if (!cameraRef.current || busy) return;
    setBusy(true);
    setError("");
    try {
      const picture = await cameraRef.current.takePictureAsync({ quality: 0.85 });
      if (!picture?.uri) throw new Error("The camera did not return an image.");

      const directory = `${FileSystem.documentDirectory}camera-notes/`;
      await FileSystem.makeDirectoryAsync(directory, { intermediates: true });
      const savedUri = `${directory}note-${Date.now()}.jpg`;
      await FileSystem.copyAsync({ from: picture.uri, to: savedUri });
      setPreview({ uri: savedUri, name: `note-${Date.now()}.jpg`, type: "image/jpeg" });
    } catch (captureError) {
      setError(captureError.message || "Could not capture or save the photo.");
    } finally {
      setBusy(false);
    }
  }

  async function enableCamera() {
    setError("");
    const result = await requestPermission();
    if (!result.granted) {
      setError(result.canAskAgain
        ? "Camera permission is needed to photograph handwritten notes."
        : "Camera access is blocked. Enable it in your device settings to capture notes.");
    }
  }

  function usePhotoInNote() {
    if (!preview) return;
    setCapturedImage(preview);
    navigation.navigate("MainTabs", { screen: "Notes" });
  }

  if (!permission?.granted) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.permission}>
          <Text style={styles.icon}>▣</Text>
          <Text style={styles.title}>Capture handwritten notes</Text>
          <Text style={styles.body}>
            CampusMate uses your camera only when you choose to take a study
            photo. The image is saved in this app and is not uploaded.
          </Text>
          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
          <Pressable accessibilityRole="button" onPress={enableCamera} style={styles.primaryButton}>
            <Text style={styles.primaryText}>Allow camera access</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {preview ? (
          <Image source={{ uri: preview.uri }} style={styles.preview} resizeMode="contain" />
        ) : (
          <CameraView ref={cameraRef} style={styles.preview} facing={facing} />
        )}
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        <View style={styles.actions}>
          {preview ? (
            <>
              <Pressable accessibilityRole="button" onPress={() => setPreview(null)} style={styles.secondaryButton}>
                <Text style={styles.secondaryText}>Retake photo</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={usePhotoInNote} style={styles.primaryButton}>
                <Text style={styles.primaryText}>Use in a note</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Pressable accessibilityRole="button" onPress={() => setFacing((current) => current === "back" ? "front" : "back")} style={styles.secondaryButton}>
                <Text style={styles.secondaryText}>Flip camera</Text>
              </Pressable>
              <Pressable accessibilityRole="button" disabled={busy} onPress={capturePhoto} style={styles.primaryButton}>
                {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Take photo</Text>}
              </Pressable>
            </>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#151525" },
  container: { flex: 1, padding: 16 },
  permission: { flex: 1, justifyContent: "center", padding: 26, backgroundColor: colors.background },
  icon: { color: colors.primary, fontSize: 36, marginBottom: 16 },
  title: { color: colors.text, fontSize: 23, fontWeight: "800" },
  body: { color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 10, marginBottom: 22 },
  preview: { flex: 1, overflow: "hidden", borderRadius: 22, backgroundColor: "#242436" },
  actions: { flexDirection: "row", gap: 10, paddingTop: 14 },
  primaryButton: { minHeight: 50, borderRadius: 14, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", paddingHorizontal: 18, flex: 1 },
  primaryText: { color: "#fff", fontSize: 13, fontWeight: "800" },
  secondaryButton: { minHeight: 50, borderWidth: 1, borderColor: "#78788e", borderRadius: 14, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", paddingHorizontal: 18, flex: 1 },
  secondaryText: { color: colors.text, fontSize: 13, fontWeight: "700" },
  error: { color: colors.danger, backgroundColor: "#fff1f3", borderRadius: 12, padding: 12, fontSize: 12, lineHeight: 18, marginBottom: 12 },
});
