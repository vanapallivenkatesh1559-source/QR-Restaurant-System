
const express = require("express");
const router = express.Router();

// ==================================
// IMPORT CONTROLLER
// ==================================

const employeeController = require("../controllers/employeeController");

// ==================================
// IMPORT MIDDLEWARE
// ==================================

const authMiddleware = require("../middleware/authMiddleware");
const subAdminAuthMiddleware = require("../middleware/subAdminAuthMiddleware");

// Support both direct and named middleware exports.
const protectSuperAdmin =
  typeof authMiddleware === "function"
    ? authMiddleware
    : authMiddleware.protectSuperAdmin;

const protectSubAdmin =
  typeof subAdminAuthMiddleware === "function"
    ? subAdminAuthMiddleware
    : subAdminAuthMiddleware.protectSubAdmin;

// ==================================
// VALIDATE MIDDLEWARE
// ==================================

if (typeof protectSuperAdmin !== "function") {
  throw new Error(
    "protectSuperAdmin is not a function. Check authMiddleware.js exports."
  );
}

if (typeof protectSubAdmin !== "function") {
  throw new Error(
    "protectSubAdmin is not a function. Check subAdminAuthMiddleware.js exports."
  );
}

// ==================================
// VALIDATE CONTROLLER FUNCTIONS
// ==================================

const requiredMethods = [
  "getEmployeeRestaurants",
  "getEmployees",
  "getEmployeeById",
  "addEmployee",
  "updateEmployee",
  "deleteEmployee",
  "importEmployees",
];

requiredMethods.forEach((method) => {
  if (typeof employeeController[method] !== "function") {
    throw new Error(
      `Employee controller function "${method}" is missing or not exported correctly.`
    );
  }
});

// ==================================
// ROLE SCOPE MIDDLEWARE
// ==================================

const superAdminOnly = (req, res, next) => {
  req.employeeScope = "superAdmin";
  next();
};

const subAdminOnly = (req, res, next) => {
  req.employeeScope = "subAdmin";
  next();
};

// ==================================
// SUPER ADMIN ROUTES
// ==================================

router.get(
  "/super-admin/restaurants",
  protectSuperAdmin,
  superAdminOnly,
  employeeController.getEmployeeRestaurants
);

router.get(
  "/super-admin",
  protectSuperAdmin,
  superAdminOnly,
  employeeController.getEmployees
);

router.get(
  "/super-admin/:id",
  protectSuperAdmin,
  superAdminOnly,
  employeeController.getEmployeeById
);

router.post(
  "/super-admin",
  protectSuperAdmin,
  superAdminOnly,
  employeeController.addEmployee
);

router.post(
  "/super-admin/import",
  protectSuperAdmin,
  superAdminOnly,
  employeeController.importEmployees
);

router.put(
  "/super-admin/:id",
  protectSuperAdmin,
  superAdminOnly,
  employeeController.updateEmployee
);

router.delete(
  "/super-admin/:id",
  protectSuperAdmin,
  superAdminOnly,
  employeeController.deleteEmployee
);

// ==================================
// SUB ADMIN ROUTES
// ==================================

router.get(
  "/",
  protectSubAdmin,
  subAdminOnly,
  employeeController.getEmployees
);

router.get(
  "/:id",
  protectSubAdmin,
  subAdminOnly,
  employeeController.getEmployeeById
);

router.post(
  "/",
  protectSubAdmin,
  subAdminOnly,
  employeeController.addEmployee
);

router.post(
  "/import",
  protectSubAdmin,
  subAdminOnly,
  employeeController.importEmployees
);

router.put(
  "/:id",
  protectSubAdmin,
  subAdminOnly,
  employeeController.updateEmployee
);

router.delete(
  "/:id",
  protectSubAdmin,
  subAdminOnly,
  employeeController.deleteEmployee
);

// ==================================
// EXPORT ROUTER
// ==================================

module.exports = router;
