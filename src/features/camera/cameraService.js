import { Camera } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";

const CAMERA_NOTES_DIR = `${FileSystem.documentDirectory}camera-notes/`;

export async function requestCameraAccess() {
  const result = await Camera.requestCameraPermissionsAsync();
  if (!result.granted) {
    throw new Error(
      result.canAskAgain
        ? "Camera permission is needed to photograph handwritten notes."
        : "Camera access is blocked. Enable it in your device settings to capture notes.",
    );
  }
  return result;
}

export async function persistNoteImage(sourceUri, prefix = "note") {
  if (!sourceUri) {
    throw new Error("No image was provided.");
  }
  await FileSystem.makeDirectoryAsync(CAMERA_NOTES_DIR, { intermediates: true });
  const filename = `${prefix}-${Date.now()}.jpg`;
  const savedUri = `${CAMERA_NOTES_DIR}${filename}`;
  await FileSystem.copyAsync({ from: sourceUri, to: savedUri });
  return {
    uri: savedUri,
    name: filename,
    type: "image/jpeg",
  };
}

export async function pickImageFromGallery() {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error(
      permission.canAskAgain
        ? "Photo library permission is needed to select study note images."
        : "Photo library access is blocked. Enable it in your device settings to choose an image.",
    );
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: false,
    quality: 0.85,
  });

  if (result.canceled || !result.assets?.length) {
    return null;
  }

  const asset = result.assets[0];
  return persistNoteImage(asset.uri, "gallery-note");
}
