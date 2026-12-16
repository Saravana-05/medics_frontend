import { useEffect, useState } from "react";
import axios from "axios";
import { BOOKS_API_BASE_URL } from "../config/apiConfig";
import { readActiveBook } from "./bookService";

const api = axios.create({ baseURL: BOOKS_API_BASE_URL.replace(/\/+$/, "") + "/api/v1" });
api.interceptors.request.use(config => {
  const code = readActiveBook()?.book_code;
  if (!code) throw new Error("Open a book first.");
  config.headers.set("X-Book-Code", code);
  return config;
});
api.interceptors.response.use(undefined, error => {
  if (axios.isCancel(error)) throw error;
  const detail = error.response?.data?.detail;
  throw new Error(typeof detail === "string" ? detail : (error.response ? "The workspace request failed." : error.message), { cause: error });
});

export const getDropdowns = signal => api.get("/dropdowns", { signal }).then(({ data }) => data).catch(error => {
  if (error.cause?.response?.status === 404) return { items: [] };
  throw error;
});
export const saveDropdown = (item, id) => id
  ? api.put("/dropdowns/" + encodeURIComponent(id), item)
  : api.post("/dropdowns", item);
export const removeDropdown = id => api.delete("/dropdowns/" + encodeURIComponent(id));

const patients = "/doctor-desk/patients";
export const getDeskPatients = signal => api.get(patients, { signal }).then(({ data }) => data);
export async function saveDeskPatient(profile, consultation, create = false, prescriber) {
  const payload = { profile, consultation, prescriber };
  const { data } = create ? await api.post(patients, payload)
    : await api.put(patients + "/" + encodeURIComponent(profile.id), payload);
  return data;
}
export const removeDeskPatient = id => api.delete(patients + "/" + encodeURIComponent(id));
export const getSavedPrescription = (id, signal) => api.get(`${patients}/${encodeURIComponent(id)}/prescription`, { signal }).then(({ data }) => data);

export function useDeskEntries(collection) {
  const [entries, setEntries] = useState([]);
  const [error, setError] = useState("");
  const url = "/doctor-desk/entries/" + encodeURIComponent(collection);

  useEffect(() => {
    const controller = new AbortController();
    api.get(url, { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted) setEntries(data);
    }).catch(failure => {
      if (!controller.signal.aborted) setError(failure.message);
    });
    return () => controller.abort();
  }, [url]);

  async function save(entry) {
    setError("");
    try {
      const { data } = entry.id
        ? await api.put(url + "/" + encodeURIComponent(entry.id), entry)
        : await api.post(url, entry);
      setEntries(previous => entry.id ? previous.map(item => item.id === data.id ? data : item) : [...previous, data]);
      return true;
    } catch (failure) {
      setError(failure.message);
      return false;
    }
  }

  async function remove(id) {
    setError("");
    try {
      await api.delete(url + "/" + encodeURIComponent(id));
      setEntries(previous => previous.filter(item => item.id !== id));
      return true;
    } catch (failure) {
      setError(failure.message);
      return false;
    }
  }

  return { entries, error, save, remove, setError };
}
