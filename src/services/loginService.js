// src/services/loginService.js
import axios from 'axios';
import { API_BASE_URL, API_ENDPOINTS } from '../config/apiConfig';

const usersApi = axios.create({ baseURL: API_BASE_URL.replace(/\/+$/, ""), timeout: 10000 });

export const loginSetup = async () => (await usersApi.get("/api/users/setup")).data;

export const loginUser = async (clientId, email, password) => {
  const form = new URLSearchParams({ client_id: clientId, email, password });
  return (await usersApi.post(API_ENDPOINTS.LOGIN, form)).data;
};

// Get user role by email (if you have a separate endpoint)
export const getUserRole = async (email) => {
  try {
    const response = await axios.get(`${API_BASE_URL}${API_ENDPOINTS.USER_ROLES}`);
    // Find user by email
    const user = response.data.find(u => u.email === email);
    return user;
  } catch (error) {
    console.error('Error fetching user role:', error);
    return null;
  }
};

// Get all user roles (to map role_name to role)
export const getAllUserRoles = async () => {
  try {
    const response = await axios.get(`${API_BASE_URL}${API_ENDPOINTS.USER_ROLES}`);
    return response.data || [];
  } catch (error) {
    console.error('Error fetching user roles:', error);
    throw error;
  }
};

// Map role_name to role type
export const mapRoleToUserType = (roleName) => {
  const roleMap = {
    'OP Desk': 'doctor',
    'Front Desk': 'office',
    'Platform Desk': 'platform',
  };
  return roleMap[roleName] || 'doctor';
};