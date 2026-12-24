const configuredApi = import.meta.env.VITE_API_BASE_URL;
const configuredBooks = import.meta.env.VITE_BOOKS_API_BASE_URL;

// The bundled server chooses its port at launch. Keep any path prefix and
// explicitly configured remote origin when building the desktop UI.
const desktopApi = value => (value ?? "").replace(/^http:\/\/(?:localhost|127\.0\.0\.1):8000(?=\/|$)/i, "");

export const API_BASE_URL = import.meta.env.MODE === "desktop"
  ? desktopApi(configuredApi)
  : configuredApi || "https://apimedix.skiode.com/";
export const BOOKS_API_BASE_URL = import.meta.env.MODE === "desktop"
  ? desktopApi(configuredBooks || configuredApi)
  : configuredBooks || API_BASE_URL;

export const API_ENDPOINTS = {
  LOGIN: '/api/users/login',
  USER_ROLES: '/api/user-roles/',
  CREATE_BOOK: '/api/v1/books/create',
};
