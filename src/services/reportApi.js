import axios from "axios";
import { BOOKS_API_BASE_URL } from "../config/apiConfig";
import { readActiveBook } from "./bookService";

const api = axios.create({ baseURL: BOOKS_API_BASE_URL.replace(/\/+$/, "") + "/api/reports" });

api.interceptors.response.use(undefined, (error) => {
  if (axios.isCancel(error)) throw error;
  const detail = error.response?.data?.detail;
  const message = Array.isArray(detail) ? detail.map((item) => item.msg).join(". ") : detail;
  throw new Error(typeof message === "string" ? message : "Could not complete the report request.", { cause: error });
});

export const listReports = (signal) => api.get("/list", { signal }).then(({ data }) => data);
export const getTemplate = (name, signal, options = {}) => api.get(`/template/${encodeURIComponent(name)}`, { signal, ...options }).then(({ data }) => data);
export const getReportSchema = (id, signal) => api.get(`/schema/${encodeURIComponent(id)}`, { signal }).then(({ data }) => data);

export async function getReportData(id, filters, signal) {
  const { data } = await api.post(`/data/${encodeURIComponent(id)}`, { report_id: id, ...filters }, {
    signal,
    headers: { "X-Book-Code": readActiveBook()?.book_code ?? "" },
  });
  return data;
}

export async function saveReportTemplate(name, mrtJson, adminKey) {
  await api.post(`/template/${encodeURIComponent(name)}`, {
    template_name: name,
    mrt_json: mrtJson,
  }, { headers: { "X-Report-Admin-Key": adminKey } });
}
