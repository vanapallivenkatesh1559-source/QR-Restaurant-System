
const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
)
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

// ==========================================
// AUTHENTICATION
// ==========================================

const getCurrentUser = () => {
  let user;

  try {
    user = JSON.parse(
      localStorage.getItem("restaurantos.user") || "null"
    );
  } catch {
    throw new Error("Invalid user session. Please log in again.");
  }

  if (!user || !user.role) {
    throw new Error("User session not found. Please log in again.");
  }

  return user;
};

const getAuthHeaders = () => {
  const token = localStorage.getItem("restaurantos.token");

  if (!token) {
    throw new Error(
      "Authentication token not found. Please log in again."
    );
  }

  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
};

// ==========================================
// API RESPONSE HANDLER
// ==========================================

const parseResponse = async (response) => {
  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error(
      `Invalid server response (${response.status}).`
    );
  }

  if (!response.ok || data.success === false) {
    if (response.status === 401) {
      throw new Error(
        "Your session has expired. Please log in again."
      );
    }

    if (response.status === 403) {
      throw new Error(
        "You do not have permission to perform this action."
      );
    }

    throw new Error(
      data.message || `Request failed (${response.status}).`
    );
  }

  return data;
};

// ==========================================
// API REQUEST HELPER
// ==========================================

const apiRequest = async (url, options = {}) => {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  });

  return parseResponse(response);
};

// ==========================================
// VALIDATE CUSTOMER ACCESS
// ==========================================

const getCustomerApiUrl = (restaurantId = null) => {
  const user = getCurrentUser();

  if (user.role === "super_admin") {
    if (!restaurantId) {
      throw new Error(
        "Please select a restaurant to view its customers."
      );
    }

    return (
      `${API_BASE_URL}/api/customers/super-admin` +
      `?restaurantId=${encodeURIComponent(restaurantId)}`
    );
  }

  if (user.role === "sub_admin") {
    return `${API_BASE_URL}/api/customers`;
  }

  throw new Error(
    "Unauthorized access to Customer Management."
  );
};

export const getCustomerRestaurants = async () => {
  try {
    if (getCurrentUser().role !== "super_admin") {
      throw new Error(
        "Only Super Admins can view all customer restaurants."
      );
    }

    const data = await apiRequest(
      `${API_BASE_URL}/api/customers/super-admin/restaurants`,
      { method: "GET" }
    );

    if (!Array.isArray(data.restaurants)) {
      throw new Error("Invalid restaurants response from server.");
    }

    return data.restaurants;
  } catch (error) {
    console.error("Get Customer Restaurants API Error:", error);
    throw error;
  }
};

// ==========================================
// GET ALL CUSTOMERS
// SUPER ADMIN / SUB ADMIN
// ==========================================

export const getCustomers = async (restaurantId = null) => {
  try {
    const url = getCustomerApiUrl(restaurantId);

    const data = await apiRequest(url, {
      method: "GET",
    });

    return Array.isArray(data.customers)
      ? data.customers
      : [];
  } catch (error) {
    console.error("Get Customers API Error:", error);
    throw error;
  }
};

// ==========================================
// GET SINGLE CUSTOMER
// ==========================================

export const getCustomerById = async (
  customerId,
  restaurantId = null
) => {
  if (!customerId) {
    throw new Error("Customer ID is required.");
  }

  const customers = await getCustomers(restaurantId);

  return (
    customers.find(
      (customer) =>
        String(customer.id) === String(customerId)
    ) || null
  );
};

// ==========================================
// GET CUSTOMER ORDER HISTORY
// SUPER ADMIN / SUB ADMIN
// ==========================================

export const getCustomerOrders = async (
  customerId,
  restaurantId = null
) => {
  try {
    if (!customerId) {
      throw new Error("Customer ID is required.");
    }

    const user = getCurrentUser();

    let url;

    if (user.role === "super_admin") {
      if (!restaurantId) {
        throw new Error("Restaurant ID is required.");
      }

      url =
        `${API_BASE_URL}/api/customers/super-admin/` +
        `${encodeURIComponent(customerId)}/orders` +
        `?restaurantId=${encodeURIComponent(restaurantId)}`;
    } else if (user.role === "sub_admin") {
      url =
        `${API_BASE_URL}/api/customers/` +
        `${encodeURIComponent(customerId)}/orders`;
    } else {
      throw new Error("Unauthorized access.");
    }

    const data = await apiRequest(url, {
      method: "GET",
    });

    return Array.isArray(data.orders)
      ? data.orders
      : [];
  } catch (error) {
    console.error("Get Customer Orders API Error:", error);
    throw error;
  }
};

// ==========================================
// UPDATE CUSTOMER STATUS
// SUPER ADMIN / SUB ADMIN
// ==========================================

export const updateCustomerStatus = async (
  customerId,
  status,
  restaurantId = null
) => {
  try {
    if (!customerId) {
      throw new Error("Customer ID is required.");
    }

    if (!["Active", "Inactive"].includes(status)) {
      throw new Error("Invalid customer status.");
    }

    const user = getCurrentUser();

    let url;
    const body = { status };

    if (user.role === "super_admin") {
      if (!restaurantId) {
        throw new Error("Restaurant ID is required.");
      }

      url =
        `${API_BASE_URL}/api/customers/super-admin/` +
        `${encodeURIComponent(customerId)}/status`;

      body.restaurantId = restaurantId;
    } else if (user.role === "sub_admin") {
      url =
        `${API_BASE_URL}/api/customers/` +
        `${encodeURIComponent(customerId)}/status`;
    } else {
      throw new Error("Unauthorized access.");
    }

    const data = await apiRequest(url, {
      method: "PATCH",
      body: JSON.stringify(body),
    });

    return data.customer || null;
  } catch (error) {
    console.error("Update Customer Status API Error:", error);
    throw error;
  }
};

// ==========================================
// REFRESH CUSTOMERS FROM MONGODB
// ==========================================

export const syncCustomers = async (restaurantId = null) => {
  return getCustomers(restaurantId);
};

// ==========================================
// UPDATE CUSTOMER INFORMATION
// ==========================================

export const updateCustomer = async (
  customerId,
  updates,
  restaurantId = null
) => {
  if (!updates || typeof updates !== "object") {
    throw new Error("Valid customer updates are required.");
  }

  if (updates.status) {
    return updateCustomerStatus(
      customerId,
      updates.status,
      restaurantId
    );
  }

  throw new Error(
    "Only customer status updates are currently supported by the backend."
  );
};

// ==========================================
// RESET CUSTOMERS
// LOCAL STORAGE RESET DISABLED
// ==========================================

export const resetCustomers = () => {
  throw new Error(
    "Customer records are managed by MongoDB. Local reset is disabled."
  );
};
