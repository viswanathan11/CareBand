import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import {
  API_BASE_URL,
  LAN_API_BASE_URL,
  LAN_SOCKET_BASE_URL,
  SOCKET_BASE_URL,
} from './config';
import { tokenStorage } from './tokenStorage';

let activeApiBaseUrl = API_BASE_URL;

export function getActiveApiBaseUrl(): string {
  return activeApiBaseUrl;
}

export function getActiveSocketBaseUrl(): string {
  return activeApiBaseUrl === LAN_API_BASE_URL
    ? LAN_SOCKET_BASE_URL
    : SOCKET_BASE_URL;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    config.baseURL = activeApiBaseUrl;
    const token = await tokenStorage.getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
);

apiClient.interceptors.response.use(
  response => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & {
          _retry?: boolean;
          _lanFallback?: boolean;
        })
      | undefined;

    // If localhost (adb reverse) is unreachable, switch seamlessly to the LAN IP.
    if (
      !error.response &&
      originalRequest &&
      !originalRequest._lanFallback &&
      activeApiBaseUrl !== LAN_API_BASE_URL
    ) {
      originalRequest._lanFallback = true;
      activeApiBaseUrl = LAN_API_BASE_URL;
      apiClient.defaults.baseURL = LAN_API_BASE_URL;
      originalRequest.baseURL = LAN_API_BASE_URL;
      return apiClient(originalRequest);
    }

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/refresh')
    ) {
      originalRequest._retry = true;
      try {
        const refreshToken = await tokenStorage.getRefreshToken();
        if (refreshToken) {
          const res = await axios.post(`${activeApiBaseUrl}/auth/refresh`, {
            refreshToken,
          });
          const { accessToken, refreshToken: nextRefresh } = res.data?.data || res.data;
          if (accessToken) {
            await tokenStorage.setTokens(accessToken, nextRefresh);
            originalRequest.headers.Authorization = `Bearer ${accessToken}`;
            return apiClient(originalRequest);
          }
        }
      } catch {
        await tokenStorage.clearTokens();
      }
    }

    return Promise.reject(error);
  },
);
