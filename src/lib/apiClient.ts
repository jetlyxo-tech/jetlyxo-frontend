import axios, {
  AxiosError,
  InternalAxiosRequestConfig,
} from "axios";

import { getToken, removeToken } from "./auth";
import { API_URL } from "@/config/env";

const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getToken();

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error: AxiosError) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,

  (error: AxiosError) => {
    if (error.response) {
      switch (error.response.status) {
        case 400:
          console.error("Bad Request");
          break;

        case 401:
          console.warn("Unauthorized. Please login again.");
          if (typeof window !== "undefined") {
            removeToken();
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            const currentUrl =
              window.location.pathname + window.location.search;
            sessionStorage.setItem("redirectAfterLogin", currentUrl);
            sessionStorage.setItem(
              "sessionExpired",
              "Your session has expired. Please sign in again to complete your booking."
            );
            if (window.location.pathname !== "/login") {
              window.location.href = `/login?redirect=${encodeURIComponent(currentUrl)}`;
            }
          }
          break;

        case 403:
          console.warn("Access Forbidden.");
          break;

        case 404:
          console.warn("Resource Not Found.");
          break;

        case 500:
          console.error("Internal Server Error.");
          break;

        default:
          console.error(`API Error: ${error.response.status}`);
      }
    } else if (error.request) {
      console.error(
        "Unable to connect to the server. Please check your internet connection."
      );
    } else {
      console.error(error.message);
    }

    return Promise.reject(error);
  }
);

export default apiClient;
