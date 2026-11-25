import * as Clipboard from "expo-clipboard";

export async function copyText(text) {
  const value = typeof text === "string" ? text.trim() : "";
  if (!value) {
    throw new Error("There is no text to copy.");
  }
  await Clipboard.setStringAsync(value);
  return value;
}

export async function readClipboard() {
  const value = await Clipboard.getStringAsync();
  return typeof value === "string" ? value : "";
}

export async function hasClipboardText() {
  if (typeof Clipboard.hasStringAsync === "function") {
    return Clipboard.hasStringAsync();
  }
  const value = await readClipboard();
  return Boolean(value.trim());
}
