
const express = require("express");
const router = express.Router();

const orderController = require("../controllers/orderController");

const protectSuperAdmin = require("../middleware/authMiddleware");
const protectSubAdmin = require("../middleware/subAdminAuthMiddleware");

// ==================================
// CHECK CONTROLLER EXPORTS
// ==================================

if (typeof orderController.createOrder !== "function") {
  throw new Error("createOrder controller is missing");
}

if (typeof orderController.getRestaurantOrders !== "function") {
  throw new Error("getRestaurantOrders controller is missing");
}

if (typeof orderController.updateOrderStatus !== "function") {
  throw new Error("updateOrderStatus controller is missing");
}

if (typeof orderController.updateAllOrderStatus !== "function") {
  throw new Error("updateAllOrderStatus controller is missing");
}

if (typeof orderController.getAllOrders !== "function") {
  throw new Error("getAllOrders controller is missing");
}

// ==================================
// CUSTOMER ORDER ROUTES
// ==================================

router.post("/", orderController.createOrder);

// ==================================
// SUB ADMIN ORDER ROUTES
// ==================================

router.get(
  "/restaurant",
  protectSubAdmin,
  orderController.getRestaurantOrders
);

router.patch(
  "/:id/status",
  protectSubAdmin,
  orderController.updateOrderStatus
);

router.patch(
  "/:id/payment-status",
  protectSubAdmin,
  orderController.updateRestaurantPaymentStatus
);

// ==================================
// SUPER ADMIN ORDER ROUTES
// ==================================

router.get(
  "/",
  protectSuperAdmin,
  orderController.getAllOrders
);

router.patch(
  "/super-admin/:id/status",
  protectSuperAdmin,
  orderController.updateAllOrderStatus
);

router.patch(
  "/super-admin/:id/payment-status",
  protectSuperAdmin,
  orderController.updateAllPaymentStatus
);

module.exports = router;
