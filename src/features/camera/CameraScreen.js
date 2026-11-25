import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useMedia } from "../../context/MediaContext";
import { persistNoteImage, pickImageFromGallery } from "./cameraService";
import colors from "../../theme/colors";

export default function CameraScreen({ navigation }) {
  const cameraRef = useRef(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState("back");
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState("");
  const { setCapturedImage } = useMedia();

  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) {
      requestPermission().catch(() => {});
    }
  }, [permission, requestPermission]);

  async function capturePhoto() {
    if (!cameraRef.current || busy) return;
    setBusy(true);
    setError("");
    setStatusMessage("");
    try {
      const picture = await cameraRef.current.takePictureAsync({ quality: 0.85 });
      if (!picture?.uri) throw new Error("The camera did not return an image.");
      const saved = await persistNoteImage(picture.uri, "note");
      setPreview(saved);
      setStatusMessage("Photo captured. Review it below or attach it to a study note.");
    } catch (captureError) {
      setError(captureError.message || "Could not capture or save the photo.");
    } finally {
      setBusy(false);
    }
  }

  async function handlePickFromGallery() {
    if (busy) return;
    setBusy(true);
    setError("");
    setStatusMessage("");
    try {
      const picked = await pickImageFromGallery();
      if (!picked) return;
      setPreview(picked);
      setStatusMessage("Image selected from gallery. Confirm below to attach it to a note.");
    } catch (galleryError) {
      setError(galleryError.message || "Could not pick an image from your gallery.");
    } finally {
      setBusy(false);
    }
  }

  async function enableCamera() {
    setError("");
    try {
      const result = await requestPermission();
      if (!result.granted) {
        setError(
          result.canAskAgain
            ? "Camera permission is needed to photograph handwritten notes."
            : "Camera access is blocked. Enable it in your device settings to capture notes.",
        );
      }
    } catch (permissionError) {
      setError(permissionError.message || "Could not request camera permission.");
    }
  }

  function usePhotoInNote() {
    if (!preview) return;
    setCapturedImage(preview);
    navigation.navigate("MainTabs", {
      screen: "Notes",
      params: { scannedImage: preview },
    });
  }

  if (!permission?.granted) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.permission}>
          <Text style={styles.icon}>📷</Text>
          <Text style={styles.title}>Scan My Notes</Text>
          <Text style={styles.body}>
            Learnova uses your camera only when you choose to photograph handwritten study notes. Images stay on your device unless you attach them locally.
          </Text>
          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
          {statusMessage ? <Text accessibilityRole="status" style={styles.status}>{statusMessage}</Text> : null}
          <View style={styles.permissionActions}>
            <Pressable accessibilityRole="button" onPress={enableCamera} style={styles.primaryButton}>
              <Text style={styles.primaryText}>Allow camera access</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={busy} onPress={handlePickFromGallery} style={styles.secondaryButton}>
              <Text style={styles.secondaryText}>{busy ? "Opening..." : "Choose from gallery"}</Text>
            </Pressable>
          </View>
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
        {statusMessage ? <Text accessibilityRole="status" style={styles.status}>{statusMessage}</Text> : null}
        {preview ? (
          <Text style={styles.ocrNotice}>
            Note: Automatic OCR text extraction is not included in this build. Attach the scanned image directly to a new or existing note.
          </Text>
        ) : null}
        <View style={styles.actions}>
          {preview ? (
            <>
              <Pressable accessibilityRole="button" onPress={() => { setPreview(null); setStatusMessage(""); }} style={styles.secondaryButton}>
                <Text style={styles.secondaryText}>Retake</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={usePhotoInNote} style={styles.primaryButton}>
                <Text style={styles.primaryText}>Attach to Note</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Pressable accessibilityRole="button" disabled={busy} onPress={handlePickFromGallery} style={styles.secondaryButton}>
                <Text style={styles.secondaryText}>Gallery</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => setFacing((current) => (current === "back" ? "front" : "back"))} style={styles.secondaryButton}>
                <Text style={styles.secondaryText}>Flip</Text>
              </Pressable>
              <Pressable accessibilityRole="button" disabled={busy} onPress={capturePhoto} style={styles.primaryButton}>
                {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Capture</Text>}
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
  icon: { fontSize: 36, marginBottom: 16 },
  title: { color: colors.text, fontSize: 23, fontWeight: "800" },
  body: { color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 10, marginBottom: 22 },
  permissionActions: { gap: 10 },
  preview: { flex: 1, overflow: "hidden", borderRadius: 22, backgroundColor: "#242436" },
  actions: { flexDirection: "row", gap: 10, paddingTop: 14 },
  primaryButton: { minHeight: 50, borderRadius: 14, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", paddingHorizontal: 16, flex: 1.2 },
  primaryText: { color: "#fff", fontSize: 13, fontWeight: "800" },
  secondaryButton: { minHeight: 50, borderWidth: 1, borderColor: "#78788e", borderRadius: 14, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", paddingHorizontal: 12, flex: 1 },
  secondaryText: { color: colors.text, fontSize: 13, fontWeight: "700" },
  error: { color: colors.danger, backgroundColor: "#fff1f3", borderRadius: 12, padding: 12, fontSize: 12, lineHeight: 18, marginTop: 12 },
  status: { color: colors.success, backgroundColor: "#eaf7f2", borderRadius: 12, padding: 12, fontSize: 12, lineHeight: 18, marginTop: 12 },
  ocrNotice: { color: "#d7d8e8", fontSize: 11, lineHeight: 16, marginTop: 10, textAlign: "center" },
});
