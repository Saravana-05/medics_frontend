import axios from "axios";
import { BOOKS_API_BASE_URL } from "../config/apiConfig";
import { readActiveBook } from "./bookService";

const api = axios.create({ baseURL: BOOKS_API_BASE_URL.replace(/\/+$/, "") + "/api/v1/books/restore" });

export async function restoreRequest(path, { data, params, token, signal } = {}) {
  try {
    const response = await api.request({
      url: path, method: data === undefined ? "GET" : "POST", data, params, signal,
      headers: { "X-Restore-Token": token, "X-Book-Code": readActiveBook()?.book_code },
    });
    return response.data;
  } catch (error) {
    if (axios.isCancel(error)) throw error;
    const detail = error.response?.data?.detail;
    const failure = new Error(typeof detail === "string" ? detail : "Restore request failed. Please try again.");
    failure.status = error.response?.status;
    throw failure;
  }
}
