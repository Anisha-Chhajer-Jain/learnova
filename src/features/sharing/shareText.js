import { shareTextContent } from "./shareService";

export async function shareText(message, title = "Share with a classmate") {
  const result = await shareTextContent(message, title);
  return result.action;
}
