import { useEffect, useState, useCallback } from "react";
import api, { getApiErrorMessage } from "../services/api";

export default function useRemoteList(endpoint, resourceName, userId) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const url = userId ? `${endpoint}?userId=${userId}` : endpoint;
      const response = await api.get(url);
      const data = response?.data;
      if (Array.isArray(data)) {
        setItems(data);
      } else if (data && typeof data === "object") {
        const key = resourceName || Object.keys(data)[0];
        setItems(Array.isArray(data[key]) ? data[key] : []);
      } else {
        setItems([]);
      }
    } catch (e) {
      setError(getApiErrorMessage ? getApiErrorMessage(e) : (e?.message || "Error"));
    } finally {
      setLoading(false);
    }
  }, [endpoint, resourceName, userId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const reload = async () => {
    await fetchData();
  };

  const save = async (values, editingId = null) => {
    const payload = userId && !values.userId ? { ...values, userId } : values;
    const res = editingId
      ? await api.put(`${endpoint}/${editingId}`, payload)
      : await api.post(endpoint, payload);
    await reload();
    return res?.data;
  };

  const remove = async (id) => {
    await api.delete(`${endpoint}/${id}`);
    await reload();
  };

  const update = async (id, values) => {
    const res = await api.put(`${endpoint}/${id}`, values);
    await reload();
    return res?.data;
  };

  return { items, loading, error, reload, save, remove, update, pendingCount: 0 };
}
