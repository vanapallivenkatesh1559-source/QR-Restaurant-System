import axios from "axios";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000")
  .trim()
  .replace(/\/+$/, "")
  .replace(/\/api$/i, "");

const tableApi = axios.create({
  baseURL: `${API_URL}/api/tables`,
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
    throw new Error("Please log in again to manage tables.");
  }

  if (!["super_admin", "sub_admin"].includes(user.role)) {
    throw new Error("Admin authentication is required to manage tables.");
  }

  return { token, isSuperAdmin: user.role === "super_admin" };
};

const getRequestConfig = (restaurantId) => {
  const { token, isSuperAdmin } = getSession();
  if (isSuperAdmin && !restaurantId) {
    throw new Error("Select a restaurant before managing tables.");
  }

  return {
    headers: { Authorization: `Bearer ${token}` },
    ...(isSuperAdmin ? { params: { restaurantId } } : {}),
  };
};

const getEndpoint = () =>
  getSession().isSuperAdmin ? "/super-admin" : "";

const normalizeTable = (table) => ({
  ...table,
  id: String(table._id || table.id),
  tableName: table.tableName || table.tableNumber || "",
  type: table.type || table.section || "Indoor",
  description: table.description || "",
  status: table.status || "Available",
});

const handleRequestError = (error, fallback) => {
  console.error(fallback, error.response?.data || error.message);
  throw new Error(error.response?.data?.message || error.message || fallback);
};

export const getTables = async (restaurantId = "") => {
  try {
    const response = await tableApi.get(
      getEndpoint(),
      getRequestConfig(restaurantId)
    );
    return (response.data.tables || []).map(normalizeTable);
  } catch (error) {
    handleRequestError(error, "Unable to load tables.");
  }
};

export const createTable = async (tableData, restaurantId = "") => {
  try {
    const config = getRequestConfig(restaurantId);
    const response = await tableApi.post(
      getEndpoint(),
      {
        ...tableData,
        ...(getSession().isSuperAdmin ? { restaurantId } : {}),
      },
      config
    );
    return normalizeTable(response.data.table);
  } catch (error) {
    handleRequestError(error, "Unable to create table.");
  }
};

export const updateTable = async (id, tableData, restaurantId = "") => {
  try {
    const config = getRequestConfig(restaurantId);
    const response = await tableApi.put(
      `${getEndpoint()}/${encodeURIComponent(id)}`,
      {
        ...tableData,
        ...(getSession().isSuperAdmin ? { restaurantId } : {}),
      },
      config
    );
    return normalizeTable(response.data.table);
  } catch (error) {
    handleRequestError(error, "Unable to update table.");
  }
};

export const deleteTable = async (id, restaurantId = "") => {
  try {
    await tableApi.delete(
      `${getEndpoint()}/${encodeURIComponent(id)}`,
      getRequestConfig(restaurantId)
    );
  } catch (error) {
    handleRequestError(error, "Unable to delete table.");
  }
};
