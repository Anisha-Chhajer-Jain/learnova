import { Share } from "react-native";
import * as Sharing from "expo-sharing";

const SUPPORTED_EXTENSIONS = new Set(["pdf", "txt", "doc", "docx", "ppt", "pptx", "jpg", "jpeg", "png"]);

export async function shareTextContent(message, title = "Share with a classmate") {
  const trimmed = typeof message === "string" ? message.trim() : "";
  if (!trimmed) {
    throw new Error("There is no content to share.");
  }
  const result = await Share.share({ message: trimmed, title });
  if (result.action === Share.dismissedAction) {
    return { status: "dismissed", action: result.action };
  }
  return { status: "shared", action: result.action };
}

export async function shareFileContent(file) {
  if (!file?.uri) {
    throw new Error("No file is available to share.");
  }
  const name = file.name || file.uri;
  const extension = name.includes(".") ? name.split(".").pop().toLowerCase() : "";
  if (extension && !SUPPORTED_EXTENSIONS.has(extension)) {
    throw new Error(`Unsupported file type (.${extension}).`);
  }

  const available = await Sharing.isAvailableAsync();
  if (!available) {
    throw new Error("File sharing is not supported on this device.");
  }

  await Sharing.shareAsync(file.uri, {
    mimeType: file.mimeType || "application/octet-stream",
    dialogTitle: file.name ? `Share ${file.name}` : "Share study file",
  });
  return { status: "shared" };
}
