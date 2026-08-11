import axios from "axios";
import { useAuthStore } from "../store/useAuthStore";

const api = axios.create({
  baseURL: "http://127.0.0.1:8000/api/v1",
});

export const downloadApiFile = async (path, fallbackFilename = "download.pdf") => {
  const response = await api.get(path, {
    responseType: "blob",
  });

  const contentDisposition = response.headers?.["content-disposition"] || response.headers?.["Content-Disposition"] || "";
  const filenameMatch = contentDisposition.match(/filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i);
  const filename = decodeURIComponent(filenameMatch?.[1] || filenameMatch?.[2] || fallbackFilename);

  const blob = new Blob([response.data], { type: response.headers?.["content-type"] || "application/pdf" });
  const blobUrl = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = blobUrl;
  anchor.download = filename;
  anchor.rel = "noopener noreferrer";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(blobUrl);

  return filename;
};

// --- REQUEST INTERCEPTOR (The Bearer Token & Logger) ---
api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token; // Get token from Zustand
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Custom Logger: Request
    console.log(`%c [API Request] ${config.method.toUpperCase()} -> ${config.url}`, "color: #007bff; font-weight: bold", config.data || "");
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// --- RESPONSE INTERCEPTOR (The Global Error Handler & Logger) ---
api.interceptors.response.use(
  (response) => {
    // Custom Logger: Response
    console.log(`%c [API Response] ${response.status} <- ${response.config.url}`, "color: #28a745; font-weight: bold", response.data);
    return response;
  },
  (error) => {
    // If the backend says the token is expired (401), we can auto-logout
      if (error.response?.status === 401) {
    // If we're already on a login page, we don't want to redirect to /
    const isLoginPage = window.location.pathname.includes("login") || window.location.pathname === "/";
    
    useAuthStore.getState().logout();
    
    if (!isLoginPage) {
      window.location.href = "/"; 
    }
  }

    console.error(`%c [API Error] ${error.response?.status} !! ${error.config?.url}`, "color: #dc3545; font-weight: bold", error.response?.data);
    
    return Promise.reject(error);
  }
);

export default api;