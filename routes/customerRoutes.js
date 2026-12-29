
const express = require("express");
const router = express.Router();

const customerController = require("../controllers/customerController");

const protectSuperAdmin = require("../middleware/authMiddleware");
const protectSubAdmin = require("../middleware/subAdminAuthMiddleware");

// ==================================
// SUPER ADMIN CUSTOMER ROUTES
// ==================================

const requireSuperAdminScope = (req, res, next) => {
  req.customerScope = "superAdmin";
  next();
};

router.get(
  "/super-admin/restaurants",
  protectSuperAdmin,
  customerController.getCustomerRestaurants
);

// Get customers
router.get(
  "/super-admin",
  protectSuperAdmin,
  requireSuperAdminScope,
  customerController.getCustomers
);

// Get a customer's order history
router.get(
  "/super-admin/:id/orders",
  protectSuperAdmin,
  requireSuperAdminScope,
  customerController.getCustomerOrders
);

// Update customer status
router.patch(
  "/super-admin/:id/status",
  protectSuperAdmin,
  requireSuperAdminScope,
  customerController.updateCustomerStatus
);

// ==================================
// SUB ADMIN CUSTOMER ROUTES
// ==================================

// Get customers for logged-in restaurant
router.get(
  "/",
  protectSubAdmin,
  customerController.getCustomers
);

// Get a customer's order history
router.get(
  "/:id/orders",
  protectSubAdmin,
  customerController.getCustomerOrders
);

// Update customer status
router.patch(
  "/:id/status",
  protectSubAdmin,
  customerController.updateCustomerStatus
);

module.exports = router;
