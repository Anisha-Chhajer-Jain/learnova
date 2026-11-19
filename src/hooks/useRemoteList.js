import { useCallback, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Network from "expo-network";
import api, { getApiErrorMessage } from "../services/api";
import { readOfflineQueue, saveOfflineQueue } from "../services/offlineQueue";
import { remapSessionReminder } from "../features/notifications/notificationService";
import { publishList, subscribeToList } from "../services/listSync";

const syncLocks = new Map();

function getResourceKey(resourceName) {
  if (resourceName === "studySessions") return "studySession";
  return resourceName.endsWith("s") ? resourceName.slice(0, -1) : resourceName;
}

function getTempId() {
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function applyQueuedChanges(records, queue) {
  let next = [...records];
  for (const change of queue) {
    if (change.method === "POST") {
      next = [change.record, ...next.filter((item) => item._id !== change.id)];
    } else if (["PUT", "PATCH"].includes(change.method)) {
      next = next.map((item) => item._id === change.id ? { ...item, ...change.values } : item);
    } else if (change.method === "DELETE") {
      next = next.filter((item) => item._id !== change.id);
    }
  }
  return next;
}

async function requestMutation(change) {
  if (change.method === "POST") return api.post(change.path, change.values);
  if (change.method === "PUT") return api.put(`${change.path}/${change.id}`, change.values);
  if (change.method === "PATCH") return api.patch(`${change.path}/${change.id}`, change.values);
  return api.delete(`${change.path}/${change.id}`);
}

export default function useRemoteList(path, resourceName, userId) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pendingCount, setPendingCount] = useState(0);
  const cacheKey = `campusmate_cache_${userId || "workspace"}_${resourceName}`;

  const updateItems = useCallback((nextItems) => {
    setItems(nextItems);
    publishList(cacheKey, nextItems);
  }, [cacheKey]);

  useEffect(() => subscribeToList(cacheKey, setItems), [cacheKey]);

  const storeItems = useCallback(async (nextItems) => {
    updateItems(nextItems);
    try {
      await AsyncStorage.setItem(cacheKey, JSON.stringify(nextItems));
    } catch (cacheError) {
      console.warn(`Could not save the ${resourceName} cache:`, cacheError);
    }
  }, [cacheKey, resourceName, updateItems]);

  const queueChange = useCallback(async (change) => {
    const queue = await readOfflineQueue(cacheKey);
    let nextQueue = queue;
    if (change.method === "PUT" && change.id.startsWith("local-")) {
      const createIndex = queue.findIndex((item) => item.method === "POST" && item.id === change.id);
      if (createIndex >= 0) {
        nextQueue = queue.map((item, index) => index === createIndex
          ? { ...item, values: { ...item.values, ...change.values }, record: { ...item.record, ...change.values } }
          : item);
      } else {
        nextQueue = [...queue, change];
      }
    } else if (change.method === "DELETE" && change.id.startsWith("local-")) {
      nextQueue = queue.filter((item) => item.id !== change.id);
    } else if (change.method === "DELETE") {
      nextQueue = [...queue.filter((item) => !(item.id === change.id && ["PUT", "PATCH"].includes(item.method))), change];
    } else {
      nextQueue = [...queue, change];
    }
    await saveOfflineQueue(cacheKey, nextQueue);
    setPendingCount(nextQueue.length);
    return nextQueue.length;
  }, [cacheKey]);

  const syncPending = useCallback(async () => {
    if (syncLocks.has(cacheKey)) return syncLocks.get(cacheKey);
    const syncPromise = (async () => {
      let queue = await readOfflineQueue(cacheKey);
      if (!queue.length) {
        setPendingCount(0);
        return true;
      }

      const idMap = new Map();
      while (queue.length) {
        const [change, ...remaining] = queue;
        const id = idMap.get(change.id) || change.id;
        const nextChange = { ...change, id };
        try {
          const response = await requestMutation(nextChange);
          if (change.method === "POST") {
            const created = response.data[getResourceKey(resourceName)];
            if (!created?._id) throw new Error("The server did not return the saved record ID.");
            idMap.set(change.id, created._id);
            const cached = await AsyncStorage.getItem(cacheKey);
            if (cached) {
              const records = JSON.parse(cached);
              const replaced = records.map((item) => item._id === change.id ? { ...item, ...created } : item);
              await AsyncStorage.setItem(cacheKey, JSON.stringify(replaced));
              updateItems(replaced);
            }
            if (resourceName === "notes") {
              const attachmentKey = `campusmate_note_attachments_${userId || "workspace"}`;
              const savedLocations = await AsyncStorage.getItem(attachmentKey);
              if (savedLocations) {
                const locations = JSON.parse(savedLocations);
                if (locations[change.id]) {
                  locations[created._id] = locations[change.id];
                  delete locations[change.id];
                  await AsyncStorage.setItem(attachmentKey, JSON.stringify(locations));
                }
              }
              if (resourceName === "studySessions") {
                await remapSessionReminder(change.id, created._id);
              }
            }
          }
          queue = remaining.map((item) => idMap.has(item.id)
            ? { ...item, id: idMap.get(item.id) }
            : item);
          await saveOfflineQueue(cacheKey, queue);
          setPendingCount(queue.length);
        } catch (syncError) {
          setError(`Could not sync ${queue.length} saved change${queue.length === 1 ? "" : "s"}. ${getApiErrorMessage(syncError)}`);
          return false;
        }
      }
      return true;
    })();
    syncLocks.set(cacheKey, syncPromise);
    try {
      return await syncPromise;
    } finally {
      syncLocks.delete(cacheKey);
    }
  }, [cacheKey, resourceName, updateItems, userId]);

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const network = await Network.getNetworkStateAsync();
      if (network.isConnected === false) {
        const [cached, queue] = await Promise.all([
          AsyncStorage.getItem(cacheKey),
          readOfflineQueue(cacheKey),
        ]);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (!Array.isArray(parsed)) throw new Error(`The saved ${resourceName} list has an invalid format.`);
          updateItems(applyQueuedChanges(parsed, queue));
        }
        setPendingCount(queue.length);
        setError("You are offline. Saved changes will sync when your connection returns.");
        return;
      }

      const synced = await syncPending();
      const response = await api.get(path);
      const records = response.data[resourceName];
      if (!Array.isArray(records)) {
        throw new Error(`The server returned an invalid ${resourceName} list.`);
      }
      const queue = await readOfflineQueue(cacheKey);
      const visibleRecords = applyQueuedChanges(records, queue);
      updateItems(visibleRecords);
      try {
        await AsyncStorage.setItem(cacheKey, JSON.stringify(visibleRecords));
      } catch (cacheError) {
        console.warn(`Could not save the ${resourceName} cache:`, cacheError);
      }
      setPendingCount(queue.length);
      if (!queue.length) setError("");
      else if (synced) setError(`${queue.length} saved change${queue.length === 1 ? "" : "s"} still need to sync.`);
    } catch (requestError) {
      let cachedItems = null;
      let queue = [];
      try {
        const [cached, savedQueue] = await Promise.all([
          AsyncStorage.getItem(cacheKey),
          readOfflineQueue(cacheKey),
        ]);
        queue = savedQueue;
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed)) cachedItems = parsed;
        }
      } catch (cacheError) {
        console.warn(`Could not read the saved ${resourceName} data:`, cacheError);
      }

      if (cachedItems) {
        updateItems(applyQueuedChanges(cachedItems, queue));
        setError(`Showing saved data. ${getApiErrorMessage(requestError)}`);
      } else {
        setError(getApiErrorMessage(requestError));
      }
      setPendingCount(queue.length);
    } finally {
      setLoading(false);
    }
  }, [cacheKey, path, resourceName, syncPending, updateItems]);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    const subscription = Network.addNetworkStateListener((state) => {
      if (state.isConnected) reload();
    });
    return () => subscription.remove();
  }, [reload]);

  const save = useCallback(async (values, id) => {
    const localCreate = !id;
    const tempId = localCreate ? getTempId() : id;
    const record = localCreate
      ? { ...values, _id: tempId, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      : null;
    const enqueue = async (method) => {
      const change = {
        method,
        path,
        id: tempId,
        values,
        ...(record ? { record } : {}),
      };
      await queueChange(change);
      const next = localCreate
        ? [record, ...items]
        : items.map((item) => item._id === id ? { ...item, ...values, updatedAt: new Date().toISOString() } : item);
      await storeItems(next);
      setError("Saved on this device. Your changes will sync when you are online.");
      return { data: { [getResourceKey(resourceName)]: record || { ...items.find((item) => item._id === id), ...values } } };
    };

    if (localCreate && (await Network.getNetworkStateAsync()).isConnected === false) return enqueue("POST");
    if (!localCreate && (await Network.getNetworkStateAsync()).isConnected === false) return enqueue("PUT");
    try {
      const response = localCreate
        ? await api.post(path, values)
        : await api.put(`${path}/${id}`, values);
      await reload();
      return response;
    } catch (requestError) {
      if (!requestError.response) return enqueue(localCreate ? "POST" : "PUT");
      throw requestError;
    }
  }, [items, path, queueChange, reload, resourceName, storeItems]);

  const remove = useCallback(async (id) => {
    const offline = (await Network.getNetworkStateAsync()).isConnected === false;
    if (offline) {
      await queueChange({ method: "DELETE", path, id });
      await storeItems(items.filter((item) => item._id !== id));
      setError("Deleted on this device. The removal will sync when you are online.");
      return;
    }
    try {
      await api.delete(`${path}/${id}`);
      await reload();
    } catch (requestError) {
      if (!requestError.response) {
        await queueChange({ method: "DELETE", path, id });
        await storeItems(items.filter((item) => item._id !== id));
        setError("Deleted on this device. The removal will sync when you are online.");
        return;
      }
      throw requestError;
    }
  }, [items, path, queueChange, reload, storeItems]);

  const update = useCallback(async (id, values) => {
    if ((await Network.getNetworkStateAsync()).isConnected === false) {
      await queueChange({ method: "PUT", path, id, values });
      await storeItems(items.map((item) => item._id === id ? { ...item, ...values } : item));
      setError("Updated on this device. Your changes will sync when you are online.");
      return { data: { [getResourceKey(resourceName)]: { ...items.find((item) => item._id === id), ...values } } };
    }
    try {
      const response = await api.patch(`${path}/${id}`, values);
      await reload();
      return response;
    } catch (requestError) {
      if (!requestError.response) {
        await queueChange({ method: "PATCH", path, id, values });
        await storeItems(items.map((item) => item._id === id ? { ...item, ...values } : item));
        setError("Updated on this device. Your changes will sync when you are online.");
        return { data: { [getResourceKey(resourceName)]: { ...items.find((item) => item._id === id), ...values } } };
      }
      throw requestError;
    }
  }, [items, path, queueChange, reload, resourceName, storeItems]);

  return { items, loading, error, reload, save, remove, update, pendingCount };
}
