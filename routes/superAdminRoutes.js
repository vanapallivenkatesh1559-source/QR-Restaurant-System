
const express = require("express");
const router = express.Router();

// ==================================
// IMPORT CONTROLLERS
// ==================================
const {
  createSuperAdmin,
  loginSuperAdmin,
  getSuperAdminDashboard,
} = require("../controllers/superAdminController");

// ==================================
// IMPORT MIDDLEWARE
// ==================================
const protectSuperAdmin = require("../middleware/authMiddleware");

// ==================================
// VALIDATE IMPORTS
// ==================================
if (typeof createSuperAdmin !== "function") {
  throw new Error("Invalid createSuperAdmin controller");
}

if (typeof loginSuperAdmin !== "function") {
  throw new Error("Invalid loginSuperAdmin controller");
}

if (typeof getSuperAdminDashboard !== "function") {
  throw new Error("Invalid getSuperAdminDashboard controller");
}

if (typeof protectSuperAdmin !== "function") {
  throw new Error("Invalid Super Admin authentication middleware");
}

// ==================================
// PUBLIC ROUTES
// ==================================

// Register Super Admin
router.post("/register", createSuperAdmin);

// Super Admin Login
router.post("/login", loginSuperAdmin);

// ==================================
// PROTECTED ROUTES
// ==================================

// Super Admin Profile
router.get("/profile", protectSuperAdmin, (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Super Admin authenticated successfully",
    admin: req.admin,
  });
});

// Super Admin Dashboard
router.get(
  "/dashboard",
  protectSuperAdmin,
  getSuperAdminDashboard
);

// ==================================
// EXPORT ROUTER
// ==================================
module.exports = router;
