
import axios from "axios";

const RAW_API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const API_URL = RAW_API_URL
  .trim()
  .replace(/\/+$/, "")
  .replace(/\/api$/i, "");

const employeeApi = axios.create({
  baseURL: `${API_URL}/api/employees`,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach Sub Admin JWT
employeeApi.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("restaurantos.token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

const getRole = () => {
  let user;

  try {
    user = JSON.parse(
      localStorage.getItem("restaurantos.user") || "null"
    );
  } catch {
    throw new Error("Invalid user session. Please log in again.");
  }

  const role = String(user?.role || "").toLowerCase();

  if (role !== "super_admin" && role !== "sub_admin") {
    throw new Error("User session not found. Please log in again.");
  }

  return role;
};

const getEndpoint = () =>
  getRole() === "super_admin" ? "/super-admin" : "/";

const getRequestConfig = (restaurantId) => {
  const token = localStorage.getItem("restaurantos.token");

  if (!token) {
    throw new Error("Authentication token not found. Please log in again.");
  }

  const config = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  if (getRole() === "super_admin" && restaurantId) {
    config.params = { restaurantId };
  }

  return config;
};

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message ||
  error.message ||
  fallback;

// Normalize backend employee data for the existing UI
const normalizeEmployee = (employee) => ({
  ...employee,
  id: employee._id || employee.id || employee.employeeId,
  employeeId:
    employee.employeeId || employee.employeeCode || employee.id,
  status:
    String(employee.status || "Active").toLowerCase() === "active"
      ? "Active"
      : "Inactive",
  joiningDate: employee.joiningDate
    ? String(employee.joiningDate).slice(0, 10)
    : "",
  salary: Number(employee.salary) || 0,
});

// Extract employees from API response
const extractEmployees = (data) => {
  const employees =
    Array.isArray(data?.employees) ? data.employees :
    Array.isArray(data?.data?.employees) ? data.data.employees :
    Array.isArray(data?.data) ? data.data :
    Array.isArray(data) ? data : null;

  if (!employees) {
    throw new Error(data?.message || "Invalid employees response.");
  }

  return employees.map(normalizeEmployee);
};

export const getEmployeeRestaurants = async () => {
  try {
    const response = await employeeApi.get(
      "/super-admin/restaurants",
      getRequestConfig()
    );
    const restaurants = response.data?.restaurants;

    if (!Array.isArray(restaurants)) {
      throw new Error("Invalid restaurants response.");
    }

    return restaurants;
  } catch (error) {
    console.error(
      "Get Employee Restaurants Error:",
      error.response?.data || error
    );
    throw new Error(
      getErrorMessage(error, "Failed to fetch restaurants.")
    );
  }
};

// GET EMPLOYEES
export const getEmployees = async (restaurantId) => {
  try {
    const response = await employeeApi.get(
      getEndpoint(),
      getRequestConfig(restaurantId)
    );
    return extractEmployees(response.data);
  } catch (error) {
    console.error("Get Employees Error:", error.response?.data || error);
    throw new Error(
      getErrorMessage(error, "Failed to fetch employees.")
    );
  }
};

// ADD EMPLOYEE
export const addEmployee = async (employee, restaurantId) => {
  try {
    const isSuperAdmin = getRole() === "super_admin";

    if (isSuperAdmin && !restaurantId) {
      throw new Error("Please select a restaurant first.");
    }

    const payload = isSuperAdmin
      ? { ...employee, restaurantId }
      : employee;

    const response = await employeeApi.post(
      getEndpoint(),
      payload,
      getRequestConfig(restaurantId)
    );

    return response.data?.employee
      ? normalizeEmployee(response.data.employee)
      : response.data;
  } catch (error) {
    console.error("Add Employee Error:", error.response?.data || error);
    throw new Error(
      getErrorMessage(error, "Failed to add employee.")
    );
  }
};

// UPDATE EMPLOYEE
export const updateEmployee = async (id, updates, restaurantId) => {
  try {
    const response = await employeeApi.put(
      `${getEndpoint()}/${id}`,
      updates,
      getRequestConfig(restaurantId)
    );

    return response.data?.employee
      ? normalizeEmployee(response.data.employee)
      : response.data;
  } catch (error) {
    console.error("Update Employee Error:", error.response?.data || error);
    throw new Error(
      getErrorMessage(error, "Failed to update employee.")
    );
  }
};

// DELETE EMPLOYEE
export const deleteEmployee = async (id, restaurantId) => {
  try {
    const response = await employeeApi.delete(
      `${getEndpoint()}/${id}`,
      getRequestConfig(restaurantId)
    );
    return response.data;
  } catch (error) {
    console.error("Delete Employee Error:", error.response?.data || error);
    throw new Error(
      getErrorMessage(error, "Failed to delete employee.")
    );
  }
};

export default employeeApi;
