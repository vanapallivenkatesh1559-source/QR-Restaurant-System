
const express = require("express");
const router = express.Router();

const tableController = require("../controllers/tableController");

// Authentication middleware
const authMiddleware = require("../middleware/authMiddleware");
const subAdminAuthMiddleware = require("../middleware/subAdminAuthMiddleware");

// Support direct and named exports
const protectSuperAdmin =
  typeof authMiddleware === "function"
    ? authMiddleware
    : authMiddleware?.protectSuperAdmin;

const protectSubAdmin =
  typeof subAdminAuthMiddleware === "function"
    ? subAdminAuthMiddleware
    : subAdminAuthMiddleware?.protectSubAdmin;

// Validate middleware
if (typeof protectSuperAdmin !== "function") {
  throw new Error("Invalid Super Admin middleware export in tableRoutes.js");
}

if (typeof protectSubAdmin !== "function") {
  throw new Error("Invalid Sub Admin middleware export in tableRoutes.js");
}

// Validate controller methods
const requiredMethods = [
  "createTable",
  "getAllTables",
  "getTableById",
  "updateTable",
  "updateTableStatus",
  "deleteTable",
];

requiredMethods.forEach((method) => {
  if (typeof tableController?.[method] !== "function") {
    throw new Error(
      `Missing or invalid tableController method: ${method}`
    );
  }
});

// =====================================
// SUPER ADMIN SCOPE
// =====================================
const superAdminOnly = (req, res, next) => {
  req.tableScope = "superAdmin";
  next();
};

// GET ALL TABLES
router.get(
  "/super-admin",
  protectSuperAdmin,
  superAdminOnly,
  tableController.getAllTables
);

// GET SINGLE TABLE
router.get(
  "/super-admin/:id",
  protectSuperAdmin,
  superAdminOnly,
  tableController.getTableById
);

// CREATE TABLE
router.post(
  "/super-admin",
  protectSuperAdmin,
  superAdminOnly,
  tableController.createTable
);

// UPDATE TABLE
router.put(
  "/super-admin/:id",
  protectSuperAdmin,
  superAdminOnly,
  tableController.updateTable
);

// UPDATE TABLE STATUS
router.patch(
  "/super-admin/:id/status",
  protectSuperAdmin,
  superAdminOnly,
  tableController.updateTableStatus
);

// DELETE TABLE
router.delete(
  "/super-admin/:id",
  protectSuperAdmin,
  superAdminOnly,
  tableController.deleteTable
);

// =====================================
// SUB ADMIN SCOPE
// =====================================
const subAdminOnly = (req, res, next) => {
  req.tableScope = "subAdmin";
  next();
};

// GET ALL TABLES
router.get(
  "/",
  protectSubAdmin,
  subAdminOnly,
  tableController.getAllTables
);

// GET SINGLE TABLE
router.get(
  "/:id",
  protectSubAdmin,
  subAdminOnly,
  tableController.getTableById
);

// CREATE TABLE
router.post(
  "/",
  protectSubAdmin,
  subAdminOnly,
  tableController.createTable
);

// UPDATE TABLE
router.put(
  "/:id",
  protectSubAdmin,
  subAdminOnly,
  tableController.updateTable
);

// UPDATE TABLE STATUS
router.patch(
  "/:id/status",
  protectSubAdmin,
  subAdminOnly,
  tableController.updateTableStatus
);

// DELETE TABLE
router.delete(
  "/:id",
  protectSubAdmin,
  subAdminOnly,
  tableController.deleteTable
);

module.exports = router;
