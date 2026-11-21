import * as Clipboard from "expo-clipboard";

export async function copyText(text) {
  if (!text) throw new Error("There is no text to copy.");
  await Clipboard.setStringAsync(text);
}

export async function readClipboard() {
  return Clipboard.getStringAsync();
}
