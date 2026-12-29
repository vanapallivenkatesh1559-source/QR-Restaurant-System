
import axios from "axios";

const isLocalHostname = (hostname) =>
  ["localhost", "127.0.0.1", "[::1]"].includes(hostname.toLowerCase());

const apiUrl = new URL(
  import.meta.env.VITE_API_URL ||
    `${window.location.protocol}//${window.location.hostname}:5000`,
  window.location.origin
);

if (
  isLocalHostname(apiUrl.hostname) &&
  !isLocalHostname(window.location.hostname)
) {
  apiUrl.hostname = window.location.hostname;
}

const API_URL = apiUrl.href
  .replace(/\/+$/, "")
  .replace(/\/api$/i, "");

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    "Content-Type": "application/json",
  },
});

export const resolveMenuImageUrl = (image) => {
  if (typeof image !== "string" || !image.trim()) {
    return "";
  }

  try {
    let url = new URL(image.trim(), `${API_URL}/`);
    const isGoogleImageResult =
      /(^|\.)google\.[a-z.]+$/i.test(url.hostname) &&
      url.pathname === "/imgres";

    if (isGoogleImageResult) {
      const imageUrl = url.searchParams.get("imgurl");
      if (!imageUrl) return "";
      url = new URL(imageUrl);
    }

    if (
      !["http:", "https:", "data:"].includes(url.protocol)
    ) {
      return "";
    }

    if (isLocalHostname(url.hostname)) {
      const apiOrigin = new URL(API_URL);
      url.protocol = apiOrigin.protocol;
      url.host = apiOrigin.host;
    }

    return url.href;
  } catch {
    return "";
  }
};

// Existing localStorage keys for modules that do not
// yet have backend APIs.
const STORAGE_KEYS = {
  additives: "qr_restaurant_additives",
  variants: "qr_restaurant_variants",
};
const API_TYPES = ["menuItems", "categories", "extras"];

function getUser() {
  let user;

  try {
    user = JSON.parse(
      localStorage.getItem("restaurantos.user") || "null"
    );
  } catch {
    throw new Error("Invalid user session. Please log in again.");
  }

  if (!user?.role) {
    throw new Error("User session not found. Please log in again.");
  }

  return user;
}

function getRole() {
  const user = getUser();
  const role = String(user.role).toLowerCase();

  if (role !== "super_admin" && role !== "sub_admin") {
    throw new Error("Unsupported user role.");
  }

  return role;
}

function getToken() {
  const token = localStorage.getItem("restaurantos.token");

  if (!token) {
    throw new Error("Authentication token not found. Please log in again.");
  }

  return token;
}

function getResourceEndpoint(type) {
  const role = getRole();

  if (type === "menuItems") {
    return role === "super_admin"
      ? "/menus/super-admin"
      : "/menus";
  }

  return role === "super_admin"
    ? `/menu-catalog/${type}/super-admin`
    : `/menu-catalog/${type}`;
}

function getRequestConfig(restaurantId) {
  const config = {
    headers: {
      Authorization: `Bearer ${getToken()}`,
    },
  };

  // Super Admin must specify the restaurant.
  if (getRole() === "super_admin") {
    if (!restaurantId) {
      throw new Error("Please select a restaurant first.");
    }

    config.params = { restaurantId };
  }

  return config;
}

function readImageAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => reject(new Error("Unable to read the selected image."));
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Unable to read the selected image."));
        return;
      }

      resolve(reader.result);
    };

    reader.readAsDataURL(file);
  });
}

function getResponseData(response, type) {
  const result = response.data;

  if (Array.isArray(result)) return result;
  if (Array.isArray(result[type])) return result[type];
  if (Array.isArray(result.menus)) return result.menus;
  if (Array.isArray(result.menuItems)) return result.menuItems;
  if (Array.isArray(result.data)) return result.data;

  return result.data || result.menu || result;
}

function normalizeMenuPayload(data) {
  return {
    name: data.name?.trim(),
    description: data.description || "",
    category: data.category || data.categoryName || data.categoryId || "",
    price: Number(data.price),
    image: data.image || "",
    foodType: data.foodType || "Veg",
    isAvailable:
      typeof data.isAvailable === "boolean"
        ? data.isAvailable
        : data.availability
          ? data.availability === "Available"
          : data.status !== "Inactive",
  };
}

function normalizeCatalogPayload(type, data) {
  const payload = {
    name: data.name?.trim(),
    description: data.description || "",
    status: data.status || "Active",
  };

  if (type === "categories") {
    payload.image = data.image || "";
    payload.displayOrder =
      data.displayOrder === "" || data.displayOrder === undefined
        ? 1
        : Number(data.displayOrder);
  } else if (type === "extras") {
    payload.price = Number(data.price);
  }

  return payload;
}

function getStorageKey(type) {
  const key = STORAGE_KEYS[type];

  if (!key) {
    throw new Error(`Invalid food menu type: ${type}`);
  }

  return key;
}

function readItems(type) {
  try {
    const saved = localStorage.getItem(getStorageKey(type));

    if (!saved) return [];

    const parsed = JSON.parse(saved);

    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Food menu storage error:", error);
    return [];
  }
}

function ensureApiType(type) {
  if (!API_TYPES.includes(type)) {
    throw new Error(
      `${type} is not connected to the MongoDB API yet.`
    );
  }
}

function normalizePayload(type, data) {
  return type === "menuItems"
    ? normalizeMenuPayload(data)
    : normalizeCatalogPayload(type, data);
}

function getItemKey(type) {
  if (type === "menuItems") return "menu";
  return type === "categories" ? "category" : "extra";
}

function handleApiError(error) {
  console.error(
    "Food Menu API Error:",
    error.response?.data || error.message
  );

  const message =
    error.response?.data?.message ||
    error.response?.data?.error ||
    error.message ||
    "Food menu request failed.";

  throw new Error(message);
}

export const foodMenuService = {
  uploadMenuImage: async (file, restaurantId) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ];

    if (!allowedTypes.includes(file?.type)) {
      throw new Error("Choose a JPG, PNG, WEBP, or GIF image.");
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new Error("Image must be no larger than 5 MB.");
    }

    try {
      const imageData = await readImageAsDataUrl(file);
      const endpoint =
        getRole() === "super_admin"
          ? "/menus/super-admin/image"
          : "/menus/image";
      const response = await api.post(
        endpoint,
        { imageData },
        getRequestConfig(restaurantId)
      );

      if (!response.data.image) {
        throw new Error("Image upload did not return an image URL.");
      }

      return response.data.image;
    } catch (error) {
      handleApiError(error);
    }
  },

  // Get all records
  getAll: async (type, restaurantId) => {
    if (!API_TYPES.includes(type)) {
      return readItems(type);
    }

    try {
      const response = await api.get(
        getResourceEndpoint(type),
        getRequestConfig(restaurantId)
      );

      return getResponseData(response, type);
    } catch (error) {
      handleApiError(error);
    }
  },

  // Add new record
  create: async (type, data, restaurantId) => {
    ensureApiType(type);

    if (!data.name?.trim()) {
      throw new Error("Name is required.");
    }

    if (
      (type === "menuItems" || type === "extras") &&
      (!Number.isFinite(Number(data.price)) || Number(data.price) < 0)
    ) {
      throw new Error("Please enter a valid price.");
    }

    try {
      const payload = normalizePayload(type, data);

      if (getRole() === "super_admin") {
        payload.restaurantId = restaurantId;
      }

      const response = await api.post(
        getResourceEndpoint(type),
        payload,
        getRequestConfig(restaurantId)
      );

      return (
        response.data[getItemKey(type)] ||
        response.data.data ||
        response.data
      );
    } catch (error) {
      handleApiError(error);
    }
  },

  // Update record
  update: async (type, id, data, restaurantId) => {
    ensureApiType(type);

    if (!id) {
      throw new Error("Menu item ID is required.");
    }

    try {
      const response = await api.put(
        `${getResourceEndpoint(type)}/${id}`,
        normalizePayload(type, data),
        getRequestConfig(restaurantId)
      );

      return (
        response.data[getItemKey(type)] ||
        response.data.data ||
        response.data
      );
    } catch (error) {
      handleApiError(error);
    }
  },

  // Delete record
  delete: async (type, id, restaurantId) => {
    ensureApiType(type);

    try {
      const response = await api.delete(
        `${getResourceEndpoint(type)}/${id}`,
        getRequestConfig(restaurantId)
      );

      return response.data;
    } catch (error) {
      handleApiError(error);
    }
  },

  // Update Active / Inactive status
  updateStatus: async (type, id, status, restaurantId) => {
    ensureApiType(type);

    if (!["Active", "Inactive"].includes(status)) {
      throw new Error("Invalid status.");
    }

    try {
      const response = await api.put(
        `${getResourceEndpoint(type)}/${id}`,
        type === "menuItems"
          ? { isAvailable: status === "Active" }
          : { status },
        getRequestConfig(restaurantId)
      );

      return (
        response.data[getItemKey(type)] ||
        response.data.data ||
        response.data
      );
    } catch (error) {
      handleApiError(error);
    }
  },
};
