
const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const protectSuperAdmin = require("../middleware/authMiddleware");

const {
  getOffers,
  createOffer,
  updateOffer,
  updateOfferStatus,
  deleteOffer,
} = require("../controllers/offerController");

const router = express.Router();

// ==================================
// VALIDATE IMPORTED HANDLERS
// ==================================

const handlers = {
  protectSuperAdmin,
  getOffers,
  createOffer,
  updateOffer,
  updateOfferStatus,
  deleteOffer,
};

Object.entries(handlers).forEach(([name, handler]) => {
  if (typeof handler !== "function") {
    throw new Error(
      `Invalid Offers route handler: ${name}. Check its import/export.`
    );
  }
});

// ==================================
// SUB ADMIN AUTHENTICATION
// ==================================

const protectSubAdmin = (req, res, next) => {
  try {
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Authentication configuration error.",
      });
    }

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication token required.",
      });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (
      decoded.role !== "sub_admin" ||
      !decoded.id ||
      !decoded.restaurantId ||
      !mongoose.Types.ObjectId.isValid(decoded.restaurantId)
    ) {
      return res.status(403).json({
        success: false,
        message: "Valid Sub Admin access required.",
      });
    }

    req.userId = String(decoded.id);
    req.restaurantId = String(decoded.restaurantId);
    req.userRole = "sub_admin";

    return next();
  } catch (error) {
    console.error("Sub Admin Authentication Error:", error.message);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired Sub Admin token.",
    });
  }
};

// ==================================
// SUPER ADMIN CONTEXT
// ==================================

const attachSuperAdmin = (req, res, next) => {
  if (!req.admin || !req.admin.id) {
    return res.status(401).json({
      success: false,
      message: "Super Admin authentication required.",
    });
  }

  req.userId = String(req.admin.id);
  req.userRole = "super_admin";

  return next();
};

// ==================================
// SUPER ADMIN OFFERS
// ==================================

// GET all offers
router.get(
  "/super-admin",
  protectSuperAdmin,
  attachSuperAdmin,
  getOffers
);

// CREATE offer
router.post(
  "/super-admin",
  protectSuperAdmin,
  attachSuperAdmin,
  createOffer
);

// UPDATE offer
router.patch(
  "/super-admin/:id",
  protectSuperAdmin,
  attachSuperAdmin,
  updateOffer
);

// UPDATE offer status
router.patch(
  "/super-admin/:id/status",
  protectSuperAdmin,
  attachSuperAdmin,
  updateOfferStatus
);

// DELETE offer
router.delete(
  "/super-admin/:id",
  protectSuperAdmin,
  attachSuperAdmin,
  deleteOffer
);

// ==================================
// SUB ADMIN OFFERS
// ==================================

// GET restaurant offers
router.get(
  "/",
  protectSubAdmin,
  getOffers
);

// CREATE restaurant offer
router.post(
  "/",
  protectSubAdmin,
  createOffer
);

// UPDATE restaurant offer
router.patch(
  "/:id",
  protectSubAdmin,
  updateOffer
);

// UPDATE restaurant offer status
router.patch(
  "/:id/status",
  protectSubAdmin,
  updateOfferStatus
);

// DELETE restaurant offer
router.delete(
  "/:id",
  protectSubAdmin,
  deleteOffer
);

// ==================================
// EXPORT ROUTER
// ==================================

module.exports = router;
