
import axios from "axios";

const RAW_API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";
const API_URL = RAW_API_URL
  .trim()
  .replace(/\/+$/, "")
  .replace(/\/api$/i, "");

const restaurantApi = axios.create({
  baseURL: `${API_URL}/api/restaurants`,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach Super Admin JWT token
restaurantApi.interceptors.request.use(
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

// GET ALL RESTAURANTS
export const getRestaurants = async () => {
  try {
    const response = await restaurantApi.get("/");

    const data = response.data;

    const restaurants =
      Array.isArray(data?.restaurants)
        ? data.restaurants
        : Array.isArray(data?.data?.restaurants)
        ? data.data.restaurants
        : Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data)
        ? data
        : null;

    if (!restaurants) {
      throw new Error(
        data?.message || "Invalid restaurants response from server."
      );
    }

    return restaurants;
  } catch (error) {
    console.error(
      "Get Restaurants Error:",
      error.response?.data || error.message
    );

    throw new Error(
      error.response?.data?.message ||
      error.message ||
      "Failed to fetch restaurants."
    );
  }
};

export default restaurantApi;
