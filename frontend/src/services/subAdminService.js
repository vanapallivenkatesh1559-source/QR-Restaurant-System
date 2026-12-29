
import axios from "axios";

const RAW_API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const API_URL = RAW_API_URL
  .trim()
  .replace(/\/+$/, "")
  .replace(/\/api$/i, "");

const subAdminApi = axios.create({
  baseURL: `${API_URL}/api/sub-admins`,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach Super Admin JWT
subAdminApi.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem("restaurantos.token") ||
      localStorage.getItem("adminToken") ||
      localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message ||
  error.message ||
  fallback;

// CREATE SUB ADMIN
export const createSubAdmin = async (payload) => {
  try {
    const response = await subAdminApi.post("/", payload);
    return response.data;
  } catch (error) {
    console.error("Create Sub Admin Error:", error.response?.data || error);
    throw new Error(getErrorMessage(error, "Failed to create Sub Admin."));
  }
};

// GET ALL SUB ADMINS
export const getSubAdmins = async () => {
  try {
    const response = await subAdminApi.get("/");
    const data = response.data;

    const admins =
      Array.isArray(data?.subAdmins) ? data.subAdmins :
      Array.isArray(data?.data?.subAdmins) ? data.data.subAdmins :
      Array.isArray(data?.data) ? data.data :
      Array.isArray(data) ? data : null;

    if (!admins) {
      throw new Error(data?.message || "Invalid Sub Admin response.");
    }

    return admins;
  } catch (error) {
    console.error("Get Sub Admins Error:", error.response?.data || error);
    throw new Error(getErrorMessage(error, "Failed to fetch Sub Admins."));
  }
};

// GET SUB ADMIN BY ID
export const getSubAdminById = async (id) => {
  try {
    const response = await subAdminApi.get(`/${id}`);
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error, "Failed to fetch Sub Admin."));
  }
};

// UPDATE SUB ADMIN
export const updateSubAdmin = async (id, payload) => {
  try {
    const response = await subAdminApi.put(`/${id}`, payload);
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error, "Failed to update Sub Admin."));
  }
};

// UPDATE SUB ADMIN STATUS
export const updateSubAdminStatus = async (id, status) => {
  try {
    const response = await subAdminApi.patch(`/${id}/status`, { status });
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error, "Failed to update status."));
  }
};

// DELETE SUB ADMIN
export const deleteSubAdmin = async (id) => {
  try {
    const response = await subAdminApi.delete(`/${id}`);
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error, "Failed to delete Sub Admin."));
  }
};

export default subAdminApi;
