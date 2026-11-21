import { Share } from "react-native";

export async function shareText(message, title = "Share with a classmate") {
  if (!message) throw new Error("There is no content to share.");
  const result = await Share.share({ message, title });
  return result.action;
}
