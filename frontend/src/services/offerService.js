
import axios from "axios";

// ======================================
// API CONFIGURATION
// ======================================

const RAW_API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

// Remove trailing slash and duplicate /api
const API_URL = RAW_API_URL
  .trim()
  .replace(/\/+$/, "")
  .replace(/\/api$/i, "");

const BASE_URL = `${API_URL}/api/offers`;

const offerApi = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// ======================================
// AUTHENTICATION
// ======================================

offerApi.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("restaurantos.token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

offerApi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("restaurantos.token");
      localStorage.removeItem("restaurantos.user");

      if (window.location.pathname !== "/login") {
        window.location.assign("/login");
      }
    }

    return Promise.reject(error);
  }
);

// ======================================
// GET LOGGED-IN USER ROLE
// ======================================

const getRole = () => {
  const user = JSON.parse(
    localStorage.getItem("restaurantos.user") || "null"
  );
  const role = String(user?.role || "")
    .toLowerCase()
    .trim();

  if (!["super_admin", "sub_admin"].includes(role)) {
    throw new Error("Please sign in again to manage offers.");
  }

  return role;
};

// ======================================
// SELECT API ROUTE
// ======================================

const getRoute = () => {
  const role = getRole();

  if (role === "sub_admin") {
    return "";
  }

  return "/super-admin";
};

// ======================================
// ERROR HANDLER
// ======================================

const handleApiError = (error, action) => {
  console.error(
    `${action} Error:`,
    error.response?.data || error.message
  );

  throw new Error(
    error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      `${action} failed.`
  );
};

// ======================================
// GET ALL OFFERS
// ======================================

export const getOffers = async (filters = {}) => {
  try {
    const response = await offerApi.get(getRoute(), {
      params: filters,
    });

    return response.data;
  } catch (error) {
    handleApiError(error, "Get Offers");
  }
};

// ======================================
// CREATE OFFER
// ======================================

export const addOffer = async (offerData) => {
  try {
    const response = await offerApi.post(
      getRoute(),
      offerData
    );

    return response.data;
  } catch (error) {
    handleApiError(error, "Create Offer");
  }
};

// ======================================
// UPDATE OFFER
// ======================================

export const updateOffer = async (id, offerData) => {
  try {
    if (!id) {
      throw new Error("Offer ID is required.");
    }

    const response = await offerApi.patch(
      `${getRoute()}/${id}`,
      offerData
    );

    return response.data;
  } catch (error) {
    handleApiError(error, "Update Offer");
  }
};

// ======================================
// UPDATE OFFER STATUS
// ======================================

export const updateOfferStatus = async (id, status) => {
  try {
    if (!id) {
      throw new Error("Offer ID is required.");
    }

    const response = await offerApi.patch(
      `${getRoute()}/${id}/status`,
      {
        status: String(status).toLowerCase(),
      }
    );

    return response.data;
  } catch (error) {
    handleApiError(error, "Update Offer Status");
  }
};

// ======================================
// DELETE OFFER
// ======================================

export const deleteOffer = async (id) => {
  try {
    if (!id) {
      throw new Error("Offer ID is required.");
    }

    const response = await offerApi.delete(
      `${getRoute()}/${id}`
    );

    return response.data;
  } catch (error) {
    handleApiError(error, "Delete Offer");
  }
};

// ======================================
// EXPORT API INSTANCE
// ======================================

export default offerApi;
