import axios from "axios";
import { getTables } from "./tableService";
import { resolveMenuImageUrl } from "./foodMenuService";

const API_URL = (
  import.meta.env.VITE_API_URL ||
  `${window.location.protocol}//${window.location.hostname}:5000`
)
  .trim()
  .replace(/\/+$/, "")
  .replace(/\/api$/i, "");

const qrApi = axios.create({
  baseURL: `${API_URL}/api/qr-codes`,
  headers: { "Content-Type": "application/json" },
});

const getSession = () => {
  let user;

  try {
    user = JSON.parse(localStorage.getItem("restaurantos.user") || "null");
  } catch {
    throw new Error("Invalid user session. Please log in again.");
  }

  const token = localStorage.getItem("restaurantos.token");
  if (!token || !user?.role) {
    throw new Error("Please log in again to manage QR codes.");
  }

  if (!["super_admin", "sub_admin"].includes(user.role)) {
    throw new Error("Admin authentication is required to manage QR codes.");
  }

  return { token, isSuperAdmin: user.role === "super_admin" };
};

const getRequestOptions = (restaurantId = "") => {
  const { token, isSuperAdmin } = getSession();
  if (isSuperAdmin && !restaurantId) {
    throw new Error("Select a restaurant before managing QR codes.");
  }

  return {
    headers: { Authorization: `Bearer ${token}` },
    ...(isSuperAdmin ? { params: { restaurantId } } : {}),
  };
};

const getEndpoint = () =>
  getSession().isSuperAdmin ? "/super-admin" : "/sub-admin";

export const getCustomerMenuUrl = (qr) => {
  const currentOrigin = window.location.origin;
  let sourceUrl = new URL(currentOrigin);

  if (qr.menuUrl) {
    try {
      const candidate = new URL(qr.menuUrl, currentOrigin);

      if (["http:", "https:"].includes(candidate.protocol)) {
        sourceUrl = candidate;
      } else {
        console.error("QR menu URL must use HTTP or HTTPS.", qr.menuUrl);
      }
    } catch (error) {
      console.error("Unable to parse QR menu URL.", error);
    }
  }

  const menuUrl = new URL("/menu", sourceUrl.origin);
  const token =
    qr.qrToken ||
    qr.token ||
    sourceUrl.searchParams.get("qr") ||
    "";

  menuUrl.searchParams.set(
    "restaurant",
    String(qr.restaurantId || sourceUrl.searchParams.get("restaurant") || "")
  );
  menuUrl.searchParams.set(
    "table",
    String(qr.tableNumber || sourceUrl.searchParams.get("table") || "")
  );
  menuUrl.searchParams.set("qr", token);

  return menuUrl.toString();
};

const normalizeQrCode = (record) => {
  const table =
    record.table && typeof record.table === "object"
      ? record.table
      : {};

  return {
    ...record,
    id: String(record._id || record.id),
    tableId: String(table._id || record.tableId || record.table || ""),
    tableNumber: String(table.tableNumber || record.tableNumber || ""),
    capacity: table.capacity || record.capacity || 0,
    restaurantId: String(
      record.restaurant?._id || record.restaurant || record.restaurantId || ""
    ),
    qrToken: record.token || record.qrToken || "",
    status: record.isActive === false ? "Inactive" : "Active",
  };
};

const handleRequestError = (error, fallback) => {
  console.error(fallback, error.response?.data || error.message);
  throw new Error(error.response?.data?.message || error.message || fallback);
};

export const getAvailableTables = async (restaurantId = "") => {
  const tables = await getTables(restaurantId);
  return tables.filter(
    (table) => !["Inactive", "Maintenance"].includes(table.status)
  );
};

export const getQrCodes = async (restaurantId = "") => {
  try {
    const response = await qrApi.get(
      getEndpoint(),
      getRequestOptions(restaurantId)
    );
    return (response.data.qrCodes || []).map(normalizeQrCode);
  } catch (error) {
    handleRequestError(error, "Unable to load QR codes.");
  }
};

export const createQrCode = async (table, restaurantId = "") => {
  try {
    if (!table?.id) {
      throw new Error("Select a valid table to generate its QR code.");
    }

    const { isSuperAdmin } = getSession();
    const response = await qrApi.post(
      `${getEndpoint()}/generate`,
      {
        tableId: table.id,
        ...(isSuperAdmin ? { restaurantId } : {}),
      },
      getRequestOptions(restaurantId)
    );
    return normalizeQrCode({
      ...response.data.qrCode,
      table: response.data.table,
      restaurant: restaurantId || response.data.qrCode.restaurant,
      menuUrl: response.data.menuUrl,
      qrImage: response.data.qrImage,
    });
  } catch (error) {
    handleRequestError(error, "Unable to generate QR code.");
  }
};

export const updateQrStatus = async (id, status, restaurantId = "") => {
  try {
    const { isSuperAdmin } = getSession();
    const response = await qrApi.patch(
      `${getEndpoint()}/${encodeURIComponent(id)}/status`,
      {
        isActive: status === "Active",
        ...(isSuperAdmin ? { restaurantId } : {}),
      },
      getRequestOptions(restaurantId)
    );
    return normalizeQrCode(response.data.qrCode);
  } catch (error) {
    handleRequestError(error, "Unable to update QR code status.");
  }
};

export const regenerateQrCode = async (qr, restaurantId = "") =>
  createQrCode(
    {
      id: qr.tableId,
      tableNumber: qr.tableNumber,
      capacity: qr.capacity,
    },
    restaurantId
  );

export const deleteQrCode = async (id, restaurantId = "") => {
  try {
    const { isSuperAdmin } = getSession();
    await qrApi.delete(
      `${getEndpoint()}/${encodeURIComponent(id)}`,
      {
        ...getRequestOptions(restaurantId),
        ...(isSuperAdmin ? { params: { restaurantId } } : {}),
      }
    );
  } catch (error) {
    handleRequestError(error, "Unable to delete QR code.");
  }
};

export const getPublicMenu = async (token) => {
  try {
    if (!token) {
      throw new Error("QR code token is required.");
    }

    const response = await qrApi.get(
      `/public/${encodeURIComponent(token)}`
    );

    return {
      ...response.data,
      menus: (response.data.menus || []).map((menu) => ({
        ...menu,
        id: String(menu._id || menu.id || ""),
        category: menu.category || "Other",
        price: Number(menu.price) || 0,
        image: resolveMenuImageUrl(menu.image),
      })),
    };
  } catch (error) {
    handleRequestError(error, "Unable to load restaurant menu.");
  }
};
