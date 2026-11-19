import AsyncStorage from "@react-native-async-storage/async-storage";

function queueKey(cacheKey) {
  return `${cacheKey}_pending_changes`;
}

export async function readOfflineQueue(cacheKey) {
  const saved = await AsyncStorage.getItem(queueKey(cacheKey));
  if (!saved) return [];
  const queue = JSON.parse(saved);
  if (!Array.isArray(queue)) {
    throw new Error("Saved offline changes have an invalid format.");
  }
  return queue;
}

export async function saveOfflineQueue(cacheKey, queue) {
  await AsyncStorage.setItem(queueKey(cacheKey), JSON.stringify(queue));
}
