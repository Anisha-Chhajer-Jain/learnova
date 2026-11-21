import { useCallback, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import api, { getApiErrorMessage } from "../services/api";

export default function useRemoteList(path, resourceName, userId) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const cacheKey = `campusmate_cache_${userId || "workspace"}_${resourceName}`;

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get(path);
      const records = response.data[resourceName];
      if (!Array.isArray(records)) {
        throw new Error(`The server returned an invalid ${resourceName} list.`);
      }
      setItems(records);
      try {
        await AsyncStorage.setItem(cacheKey, JSON.stringify(records));
      } catch (cacheError) {
        console.warn(`Could not save the ${resourceName} cache:`, cacheError);
      }
      setError("");
    } catch (requestError) {
      let cachedItems = null;
      try {
        const cached = await AsyncStorage.getItem(cacheKey);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed)) cachedItems = parsed;
        }
      } catch (cacheError) {
        console.warn(`Could not read the saved ${resourceName} cache:`, cacheError);
      }

      if (cachedItems) {
        setItems(cachedItems);
        setError(`Showing saved data. ${getApiErrorMessage(requestError)}`);
      } else {
        setError(getApiErrorMessage(requestError));
      }
    } finally {
      setLoading(false);
    }
  }, [cacheKey, path, resourceName]);

  useEffect(() => {
    reload();
  }, [reload]);

  const save = useCallback(async (values, id) => {
    const response = id
      ? await api.put(`${path}/${id}`, values)
      : await api.post(path, values);
    await reload();
    return response.data;
  }, [path, reload]);

  const remove = useCallback(async (id) => {
    await api.delete(`${path}/${id}`);
    await reload();
  }, [path, reload]);

  const update = useCallback(async (id, values) => {
    const response = await api.patch(`${path}/${id}`, values);
    await reload();
    return response.data;
  }, [path, reload]);

  return { items, loading, error, reload, save, remove, update };
}
