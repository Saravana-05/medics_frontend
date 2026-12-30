import axios from "axios";
import { BOOKS_API_BASE_URL } from "../config/apiConfig";

const ACTIVE_BOOK_KEY = "emedix.activeBook";
export const ACTIVE_BOOK_EVENT = "emedix:active-book";
const booksApi = axios.create({
  baseURL: BOOKS_API_BASE_URL.replace(/\/+$/, "") + "/api/v1/books",
});

const fieldLabels = {
  financial_year: "Financial Year",
  company_name: "Hospital / Company Name",
  short_code: "Company Code",
};

export function readActiveBook() {
  try {
    return JSON.parse(localStorage.getItem(ACTIVE_BOOK_KEY));
  } catch {
    return null;
  }
}

function saveActiveBook(book) {
  if (book) localStorage.setItem(ACTIVE_BOOK_KEY, JSON.stringify(book));
  else localStorage.removeItem(ACTIVE_BOOK_KEY);
  window.dispatchEvent(new Event(ACTIVE_BOOK_EVENT));
}

booksApi.interceptors.request.use((config) => {
  config.headers.set("X-Book-Code", readActiveBook()?.book_code ?? "");
  return config;
});

booksApi.interceptors.response.use(undefined, (error) => {
  if (axios.isCancel(error)) throw error;
  if (error.response?.status === 404 && error.config?.url === "/backup/download") {
    const failure = new Error("Backup ZIP file was not found. Create a backup first.", { cause: error });
    failure.status = 404;
    throw failure;
  }
  const detail = error.response?.data?.detail;
  if (error.response?.status === 409 && detail?.conflict_type === "overwrite_required") {
    const conflict = new Error("The existing book requires overwrite confirmation.", { cause: error });
    conflict.conflictType = detail.conflict_type;
    throw conflict;
  }
  if (typeof detail === "string" && detail) throw new Error(detail, { cause: error });
  if (Array.isArray(detail) && detail.length) {
    throw new Error(detail.map(({ loc, msg }) => {
      const label = fieldLabels[loc?.at(-1)];
      return label ? label + ": " + msg : msg;
    }).join("\n"), { cause: error });
  }
  throw new Error(error.response
    ? "Book request failed (HTTP " + error.response.status + ")."
    : "Could not reach the book service. Check whether the backend is running.", { cause: error });
});

export async function getBooks(signal) {
  const { data } = await booksApi.get("", { signal });
  return data;
}

export async function createBook({ financialYear, hospitalName, startDate }) {
  const { data } = await booksApi.post("/create", {
    financial_year: financialYear.trim(),
    company_name: hospitalName.trim(),
    start_date: startDate || null,
  });
  return data;
}

export async function openBook(bookCode) {
  const { data } = await booksApi.post("/open", { book_code: bookCode });
  saveActiveBook(data);
  return data;
}

export async function getActiveBook(signal) {
  const selectedCode = readActiveBook()?.book_code;
  const { data } = await booksApi.get("/active", { signal });
  if (readActiveBook()?.book_code === selectedCode) {
    saveActiveBook(data);
    return data;
  }
  return readActiveBook();
}

export function resetActiveBook() {
  if (readActiveBook()) saveActiveBook(null);
}

export async function closeBook() {
  await booksApi.post("/close");
  saveActiveBook(null);
}

export async function deleteBook(bookCode, token) {
  await booksApi.delete("/" + encodeURIComponent(bookCode), { headers: { "X-Restore-Token": token } });
  if (readActiveBook()?.book_code === bookCode) saveActiveBook(null);
}

export async function getBackupSettings(signal) {
  const { data } = await booksApi.get("/backup-settings", { signal });
  return data;
}

export async function getBackups(targetDrive, mode, signal) {
  const { data } = await booksApi.get("/backups", { params: { target_drive: targetDrive, mode }, signal });
  return data;
}

export async function backupBook(bookCode, targetDrive) {
  const { data } = await booksApi.post("/backup", { book_code: bookCode, target_drive: targetDrive });
  return data;
}

export async function backupAllBooks(targetDrive) {
  const { data } = await booksApi.post("/backup-all", { target_drive: targetDrive });
  return data;
}

export async function restoreBook(bookCode, targetDrive) {
  const { data } = await booksApi.post("/restore", { book_code: bookCode, target_drive: targetDrive });
  return data;
}

export async function inspectBackup(file) {
  const form = new FormData();
  form.append("file", file);
  const { data } = await booksApi.post("/backups/inspect", form);
  return data;
}

export async function restoreCreateBook({ mode, backupZipPath, bookCode, tempToken, confirmOverwrite = false }) {
  const source = tempToken ? { temp_token: tempToken } : { backup_zip_path: backupZipPath };
  const { data } = await booksApi.post("/restore-create", { mode, ...source, book_code: bookCode, confirm_overwrite: confirmOverwrite });
  return data;
}

export async function restoreAllBooks({ backupZipPath, tempToken }) {
  const source = tempToken ? { temp_token: tempToken } : { backup_zip_path: backupZipPath };
  const { data } = await booksApi.post("/restore-all", source);
  return data;
}

export const getLastOpenedBook = signal => booksApi.get("/last-opened", { signal, timeout: 2000 }).then(({ data }) => data);
export const validateBookPassword = password => booksApi.post("/validate-super-password", { password }).then(({ data }) => data);
export const createConfiguredBook = settings => booksApi.post("/create", settings).then(({ data }) => data);

export const getBackupDrives = signal =>
  booksApi.get("/backup/drives", { signal, params: { checked_at: Date.now() } }).then(({ data }) => data);

export function formatDataStatus(sourceDrive, ready) {
  const location = /^[A-Z]$/.test(sourceDrive) ? sourceDrive + "-Drive" : "Server";
  return "Installed " + location + " Data " + (ready ? "Closed & Ready" : "Open & Not Ready");
}

export const getBackupStatus = (scope, bookCode, signal) =>
  booksApi.get("/backup/status", {
    signal,
    params: { scope, ...(bookCode ? { book_code: bookCode } : {}), checked_at: Date.now() },
  }).then(({ data }) => data);

export const getBackupHistory = (scope, bookCode, signal) =>
  booksApi.get("/backup/history", {
    signal,
    params: { scope, ...(bookCode ? { book_code: bookCode } : {}) },
  }).then(({ data }) => data);

export const refreshBackupHistory = (scope, bookCode) =>
  booksApi.post("/backup/history/refresh", {
    scope,
    ...(bookCode ? { book_code: bookCode } : {}),
  }).then(({ data }) => data);

export const openBackupFolder = (path, scope, bookCode) =>
  booksApi.post("/backup/open-folder", {
    path,
    scope,
    ...(bookCode ? { book_code: bookCode } : {}),
  }).then(({ data }) => data);

export async function checkBackupDownload(scope, bookCode, drive, signal) {
  const { data } = await booksApi.get("/backup/download", {
    params: { scope, book_code: bookCode, target_drive: drive, check_only: true },
    signal,
  });
  return data.available;
}

export async function downloadBackup(scope, bookCode, drive, fileName) {
  const { data, headers } = await booksApi.get("/backup/download", {
    params: { scope, book_code: bookCode, target_drive: drive },
    responseType: "blob",
  });
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = headers["content-disposition"]?.match(/filename="([^"]+)"/)?.[1] ?? fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const backupCurrentYearBook = (bookCode, drive, user) =>
  booksApi.post("/backup", {
    book_code: bookCode,
    target_drive: drive,
    backup_user: user,
  }).then(({ data }) => data);

export const backupAllData = (drive, user) =>
  booksApi.post("/backup-all", {
    target_drive: drive,
    backup_user: user,
  }).then(({ data }) => data);
