// src/services/loginService.js
import axios from 'axios';
import { API_BASE_URL, API_ENDPOINTS } from '../config/apiConfig';

const usersApi = axios.create({ baseURL: API_BASE_URL.replace(/\/+$/, ""), timeout: 10000 });

export const loginUser = async (username, password) => {
  const form = new URLSearchParams({ username, password });
  return (await usersApi.post(API_ENDPOINTS.LOGIN, form)).data;
};
