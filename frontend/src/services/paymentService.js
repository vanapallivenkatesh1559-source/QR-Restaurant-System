import {
  getAllRestaurantOrders,
  getRestaurantOrders,
  updateAllRestaurantPaymentStatus,
  updateRestaurantPaymentStatus,
} from "./orderService";

const toPayment = (order) => ({
  id: order.id,
  orderId: order.orderId,
  transactionId:
    order.razorpayPaymentId ||
    order.razorpayOrderId ||
    "-",
  customerName: order.customerName || order.customer || "Guest",
  restaurant: order.restaurantName || "Restaurant",
  branch: order.branchName || "-",
  tableNumber: order.tableNumber || order.table || "-",
  amount: Number(order.total || 0),
  paymentMethod: order.paymentMethod || "COD",
  paymentStatus: order.paymentStatus || "Pending",
  paymentDate: order.paidAt || order.createdAt || order.date || "",
  notes:
    order.paymentMethod === "Online"
      ? `Razorpay order ${order.razorpayOrderId || "pending"}`
      : "",
});

export const getPayments = async () => {
  let user;
  try {
    user = JSON.parse(
      localStorage.getItem("restaurantos.user") || "null"
    );
  } catch {
    throw new Error("Invalid user session. Please log in again.");
  }

  if (user?.role === "sub_admin") {
    return (await getRestaurantOrders()).map(toPayment);
  }

  if (user?.role === "super_admin") {
    return (await getAllRestaurantOrders()).map(toPayment);
  }

  throw new Error("Admin authentication is required to view payments.");
};

export const updatePayment = async (id, updatedData) => {
  if (!id || updatedData?.paymentStatus !== "Paid") {
    throw new Error("A valid order and Paid status are required.");
  }

  let user;
  try {
    user = JSON.parse(
      localStorage.getItem("restaurantos.user") || "null"
    );
  } catch {
    throw new Error("Invalid user session. Please log in again.");
  }

  const order =
    user?.role === "sub_admin"
      ? await updateRestaurantPaymentStatus(id, "Paid")
      : user?.role === "super_admin"
        ? await updateAllRestaurantPaymentStatus(id, "Paid")
        : null;

  if (!order) {
    throw new Error("Admin authentication is required to update payments.");
  }

  return toPayment(order);
};
