
const STORAGE_KEY = "qr_restaurant_orders";
const LEGACY_STORAGE_KEY = "customerOrders";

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

const API_BASE_URL = apiUrl.href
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

  if (!user) {
    throw new Error("User session not found. Please log in again.");
  }

  return user;
};

const getAuthToken = () => {
  const token = localStorage.getItem("restaurantos.token");

  if (!token) {
    throw new Error(
      "Authentication token not found. Please log in again."
    );
  }

  return token;
};

const getAuthHeaders = (requiredRole = null) => {
  const token = getAuthToken();
  const user = getCurrentUser();

  if (requiredRole && user.role !== requiredRole) {
    throw new Error(
      `${requiredRole.replace("_", " ")} authentication required.`
    );
  }

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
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
    throw new Error("Invalid response received from server.");
  }

  if (!response.ok || !data.success) {
    throw new Error(
      data.message || `Request failed (${response.status})`
    );
  }

  return data;
};

// ==========================================
// NORMALIZE ORDER DATA
// ==========================================

const normalizeOrder = (order = {}) => {
  const customer =
    typeof order.customer === "object" && order.customer !== null
      ? order.customer
      : {};

  const items = Array.isArray(order.items)
    ? order.items.map((item) => ({
        ...item,
        name:
          item.name ||
          item.foodName ||
          item.title ||
          item.menuItem?.name ||
          "Food Item",
        quantity: Number(item.quantity) || 1,
        price: Number(item.price) || 0,
      }))
    : [];

  const restaurantObject =
    typeof order.restaurant === "object" &&
    order.restaurant !== null
      ? order.restaurant
      : {};

  const restaurantName =
    restaurantObject.restaurantName ||
    restaurantObject.name ||
    order.restaurantName ||
    (typeof order.restaurant === "string"
      ? order.restaurant
      : "") ||
    "Restaurant";

  const branchName =
    order.branchName ||
    order.branch?.name ||
    (typeof order.branch === "string" ? order.branch : "") ||
    restaurantObject.branchName ||
    "-";

  return {
    ...order,

    // MongoDB ID used for API updates
    id: String(order._id || order.id || ""),

    // Display order number
    orderId:
      order.orderId ||
      order._id ||
      order.id ||
      "-",

    customer:
      order.customerName ||
      customer.name ||
      (typeof order.customer === "string"
        ? order.customer
        : "") ||
      "Guest",

    customerName:
      order.customerName ||
      customer.name ||
      "Guest",

    phone:
      order.phone ||
      order.customerPhone ||
      customer.phone ||
      "",

    notes:
      order.notes ||
      customer.notes ||
      "",

    table:
      order.tableNumber ||
      order.table ||
      "N/A",

    tableNumber:
      order.tableNumber ||
      order.table ||
      "N/A",

    items,

    total: Number(
      order.totalAmount ??
      order.total ??
      order.grandTotal ??
      0
    ),

    paymentMethod:
      order.paymentMethod || "N/A",

    paymentStatus:
      order.paymentStatus || "Pending",

    status:
      order.status || "Pending",

    date:
      order.createdAt ||
      order.date ||
      new Date().toISOString(),

    createdAt:
      order.createdAt ||
      order.date ||
      new Date().toISOString(),

    orderType:
      order.orderType || "Dine In",

    restaurantName,

    // Keep restaurant name available for existing components
    restaurant: restaurantName,

    branchName,
    branch: branchName,
  };
};

// ==========================================
// GET RESTAURANT ORDERS - SUB ADMIN
// ==========================================

export const getRestaurantOrders = async () => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/orders/restaurant`,
      {
        method: "GET",
        headers: getAuthHeaders("sub_admin"),
      }
    );

    const data = await parseResponse(response);

    return (data.orders || []).map(normalizeOrder);
  } catch (error) {
    console.error("Get Restaurant Orders API Error:", error);
    throw error;
  }
};

// ==========================================
// UPDATE ORDER STATUS - SUB ADMIN
// ==========================================

export const updateRestaurantOrderStatus = async (
  orderId,
  status
) => {
  try {
    if (!orderId) {
      throw new Error("Order ID is required.");
    }

    const response = await fetch(
      `${API_BASE_URL}/api/orders/${encodeURIComponent(orderId)}/status`,
      {
        method: "PATCH",
        headers: getAuthHeaders("sub_admin"),
        body: JSON.stringify({ status }),
      }
    );

    const data = await parseResponse(response);

    return normalizeOrder(data.order);
  } catch (error) {
    console.error("Update Restaurant Order API Error:", error);
    throw error;
  }
};

export const updateRestaurantPaymentStatus = async (
  orderId,
  paymentStatus
) => {
  if (!orderId) {
    throw new Error("Order ID is required.");
  }

  const response = await fetch(
    `${API_BASE_URL}/api/orders/${encodeURIComponent(orderId)}/payment-status`,
    {
      method: "PATCH",
      headers: getAuthHeaders("sub_admin"),
      body: JSON.stringify({ paymentStatus }),
    }
  );
  const data = await parseResponse(response);
  return normalizeOrder(data.order);
};

// ==========================================
// GET ALL ORDERS - SUPER ADMIN
// ==========================================

export const getAllRestaurantOrders = async () => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/orders`,
      {
        method: "GET",
        headers: getAuthHeaders("super_admin"),
      }
    );

    const data = await parseResponse(response);

    return (data.orders || []).map(normalizeOrder);
  } catch (error) {
    console.error("Get All Restaurant Orders API Error:", error);
    throw error;
  }
};

// ==========================================
// UPDATE ORDER STATUS - SUPER ADMIN
// ==========================================

export const updateAllRestaurantOrderStatus = async (
  orderId,
  status
) => {
  try {
    if (!orderId) {
      throw new Error("Order ID is required.");
    }

    const response = await fetch(
      `${API_BASE_URL}/api/orders/super-admin/${encodeURIComponent(orderId)}/status`,
      {
        method: "PATCH",
        headers: getAuthHeaders("super_admin"),
        body: JSON.stringify({ status }),
      }
    );

    const data = await parseResponse(response);

    return normalizeOrder(data.order);
  } catch (error) {
    console.error("Update All Restaurant Order API Error:", error);
    throw error;
  }
};

export const updateAllRestaurantPaymentStatus = async (
  orderId,
  paymentStatus
) => {
  if (!orderId) {
    throw new Error("Order ID is required.");
  }

  const response = await fetch(
    `${API_BASE_URL}/api/orders/super-admin/${encodeURIComponent(orderId)}/payment-status`,
    {
      method: "PATCH",
      headers: getAuthHeaders("super_admin"),
      body: JSON.stringify({ paymentStatus }),
    }
  );
  const data = await parseResponse(response);
  return normalizeOrder(data.order);
};

// ==========================================
// CREATE CUSTOMER ORDER - MONGODB
// ==========================================

export const createCustomerOrder = async (orderData) => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/orders`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          restaurant: orderData.restaurantId,

          customerName:
            orderData.customerName ||
            orderData.customer,

          phone: orderData.phone,

          notes: orderData.notes || "",

          tableNumber:
            orderData.tableNumber ||
            orderData.table ||
            "N/A",

          items: (orderData.items || []).map((item) => ({
            name: item.name,
            quantity: Number(item.quantity),
            price: Number(item.price),
          })),

          paymentMethod:
            orderData.paymentMethod || "COD",

          orderType:
            orderData.orderType || "Dine In",
        }),
      }
    );

    const data = await parseResponse(response);

    return normalizeOrder(data.order);
  } catch (error) {
    console.error("Customer Order API Error:", error);
    throw error;
  }
};

export const createQrCustomerOrder = async (token, orderData) => {
  try {
    if (!token) {
      throw new Error("QR code token is required to place this order.");
    }

    const response = await fetch(
      `${API_BASE_URL}/api/qr-codes/public/${encodeURIComponent(token)}/orders`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customerName: orderData.customerName,
          phone: orderData.phone,
          notes: orderData.notes || "",
          whatsappOptIn: orderData.whatsappOptIn === true,
          items: (orderData.items || []).map((item) => ({
            menuItem: item.id,
            quantity: Number(item.quantity),
          })),
          paymentMethod: orderData.paymentMethod || "COD",
        }),
      }
    );

    const data = await parseResponse(response);
    return normalizeOrder({
      ...data.order,
      razorpay: data.razorpay,
    });
  } catch (error) {
    console.error("QR Customer Order API Error:", error);
    throw error;
  }
};

export const getQrPaymentConfig = async () => {
  const response = await fetch(
    `${API_BASE_URL}/api/qr-codes/payment-config`
  );
  const data = await parseResponse(response);
  return {
    onlinePaymentEnabled: data.onlinePaymentEnabled === true,
  };
};

export const verifyQrCustomerOrderPayment = async (
  token,
  orderId,
  paymentDetails
) => {
  if (!token || !orderId) {
    throw new Error("QR token and order ID are required to verify payment.");
  }

  const response = await fetch(
    `${API_BASE_URL}/api/qr-codes/public/${encodeURIComponent(token)}/orders/${encodeURIComponent(orderId)}/verify-payment`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(paymentDetails),
    }
  );

  const data = await parseResponse(response);
  return normalizeOrder(data.order);
};

// ==========================================
// LOCAL STORAGE FUNCTIONS
// RETAINED FOR EXISTING PAGES
// ==========================================

const notifyOrdersUpdated = () => {
  window.dispatchEvent(new Event("ordersUpdated"));
};

export const getOrders = () => {
  try {
    const savedOrders = localStorage.getItem(STORAGE_KEY);

    if (!savedOrders) return [];

    const orders = JSON.parse(savedOrders);

    return Array.isArray(orders) ? orders : [];
  } catch (error) {
    console.error("Error loading local orders:", error);
    return [];
  }
};

export const saveOrders = (orders) => {
  try {
    const normalizedOrders = orders.map(normalizeOrder);

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(normalizedOrders)
    );

    notifyOrdersUpdated();

    return normalizedOrders;
  } catch (error) {
    console.error("Error saving local orders:", error);
    return [];
  }
};

export const createOrder = (orderData) => {
  const orders = getOrders();

  const newOrder = normalizeOrder({
    ...orderData,
    id:
      orderData.id ||
      orderData.orderId ||
      `ORD-${Date.now()}`,
    status: "Pending",
    createdAt: new Date().toISOString(),
  });

  saveOrders([newOrder, ...orders]);

  return newOrder;
};

export const updateOrder = (orderId, updates) => {
  const orders = getOrders();

  const updatedOrders = orders.map((order) =>
    order.id === orderId || order.orderId === orderId
      ? normalizeOrder({
          ...order,
          ...updates,
        })
      : order
  );

  saveOrders(updatedOrders);

  return updatedOrders;
};

export const resetOrders = () => {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(LEGACY_STORAGE_KEY);

  notifyOrdersUpdated();

  return [];
};
