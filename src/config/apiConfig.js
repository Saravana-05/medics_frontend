// src/config/apiConfig.js

// Get API base URL from environment variables
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://82.29.164.12:5999';
export const BOOKS_API_BASE_URL = import.meta.env.VITE_BOOKS_API_BASE_URL || API_BASE_URL;
// export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://192.168.0.103:8000';

// API endpoints
export const API_ENDPOINTS = {
  LOGIN: '/api/users/login',
  USER_ROLES: '/api/user-roles/',
  CREATE_BOOK: '/api/v1/books/create',
};
