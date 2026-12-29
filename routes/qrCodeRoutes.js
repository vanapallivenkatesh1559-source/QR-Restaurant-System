
const express = require("express");
const router = express.Router();

// ==========================================
// IMPORT CONTROLLER
// ==========================================

const qrController = require("../controllers/qrCodeController");

// ==========================================
// IMPORT AUTH MIDDLEWARE
// ==========================================

const authMiddleware = require("../middleware/authMiddleware");
const subAdminAuthMiddleware = require("../middleware/subAdminAuthMiddleware");

// ==========================================
// RESOLVE AUTH MIDDLEWARE EXPORTS
// ==========================================

const protectSuperAdmin =
  typeof authMiddleware === "function"
    ? authMiddleware
    : authMiddleware?.protectSuperAdmin;

const protectSubAdmin =
  typeof subAdminAuthMiddleware === "function"
    ? subAdminAuthMiddleware
    : subAdminAuthMiddleware?.protectSubAdmin;

// ==========================================
// VALIDATE AUTH MIDDLEWARE
// ==========================================

if (typeof protectSuperAdmin !== "function") {
  throw new Error(
    "Invalid Super Admin middleware export in qrCodeRoutes.js"
  );
}

if (typeof protectSubAdmin !== "function") {
  throw new Error(
    "Invalid Sub Admin middleware export in qrCodeRoutes.js"
  );
}

// ==========================================
// VALIDATE CONTROLLER METHODS
// ==========================================

const requiredMethods = [
  "generateQRCode",
  "getQRCodes",
  "updateQRStatus",
  "deleteQRCode",
  "getPublicMenu",
  "getPublicPaymentConfig",
  "createQROrder",
  "verifyQROrderPayment",
  "handleRazorpayWebhook",
];

requiredMethods.forEach((method) => {
  if (typeof qrController[method] !== "function") {
    throw new Error(
      `Missing QR controller method: ${method}`
    );
  }
});

// ==========================================
// ROLE SCOPE MIDDLEWARE
// ==========================================

const superAdminScope = (req, res, next) => {
  req.qrScope = "superAdmin";
  next();
};

const subAdminScope = (req, res, next) => {
  req.qrScope = "subAdmin";
  next();
};

// ==========================================
// PUBLIC CUSTOMER QR ROUTES
// ==========================================

// GET: Display restaurant menu after QR scan
// URL: /api/qr-codes/public/:token

router.get(
  "/public/:token",
  qrController.getPublicMenu
);

router.get(
  "/payment-config",
  qrController.getPublicPaymentConfig
);

// POST: Customer places order from scanned QR menu
// URL: /api/qr-codes/public/:token/orders

router.post(
  "/public/:token/orders",
  qrController.createQROrder
);

router.post(
  "/public/:token/orders/:orderId/verify-payment",
  qrController.verifyQROrderPayment
);

router.post(
  "/webhooks/razorpay",
  qrController.handleRazorpayWebhook
);

// ==========================================
// SUPER ADMIN QR ROUTES
// ==========================================

// POST: Generate QR code for a restaurant table
// URL: /api/qr-codes/super-admin/generate

router.post(
  "/super-admin/generate",
  protectSuperAdmin,
  superAdminScope,
  qrController.generateQRCode
);

// GET: Get all QR codes
// URL: /api/qr-codes/super-admin

router.get(
  "/super-admin",
  protectSuperAdmin,
  superAdminScope,
  qrController.getQRCodes
);

// PATCH: Activate or deactivate QR code
// URL: /api/qr-codes/super-admin/:id/status

router.patch(
  "/super-admin/:id/status",
  protectSuperAdmin,
  superAdminScope,
  qrController.updateQRStatus
);

// DELETE: Remove a QR code
router.delete(
  "/super-admin/:id",
  protectSuperAdmin,
  superAdminScope,
  qrController.deleteQRCode
);

// ==========================================
// SUB ADMIN QR ROUTES
// ==========================================

// POST: Generate QR code for assigned restaurant table
// URL: /api/qr-codes/sub-admin/generate

router.post(
  "/sub-admin/generate",
  protectSubAdmin,
  subAdminScope,
  qrController.generateQRCode
);

// GET: Get QR codes for assigned restaurant
// URL: /api/qr-codes/sub-admin

router.get(
  "/sub-admin",
  protectSubAdmin,
  subAdminScope,
  qrController.getQRCodes
);

// PATCH: Activate or deactivate QR code
// URL: /api/qr-codes/sub-admin/:id/status

router.patch(
  "/sub-admin/:id/status",
  protectSubAdmin,
  subAdminScope,
  qrController.updateQRStatus
);

// DELETE: Remove a QR code
router.delete(
  "/sub-admin/:id",
  protectSubAdmin,
  subAdminScope,
  qrController.deleteQRCode
);

// ==========================================
// EXPORT ROUTER
// ==========================================

module.exports = router;
