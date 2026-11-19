const listenersByKey = new Map();

export function subscribeToList(cacheKey, listener) {
  const listeners = listenersByKey.get(cacheKey) || new Set();
  listeners.add(listener);
  listenersByKey.set(cacheKey, listeners);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) listenersByKey.delete(cacheKey);
  };
}

export function publishList(cacheKey, items) {
  listenersByKey.get(cacheKey)?.forEach((listener) => listener(items));
}
