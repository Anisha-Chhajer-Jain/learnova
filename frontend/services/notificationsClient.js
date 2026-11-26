/**
 * Notification client helper.
 *
 * Returns null so the app does not load `expo-notifications` in Expo Go
 * (which triggers SDK 53+ Expo Go warnings on Android). All in-app
 * notifications, Notification Center, unread badges, overdue checks,
 * and focus timer alerts continue to work via NotificationContext.
 */
export function getNotificationsModule() {
  return null;
}
