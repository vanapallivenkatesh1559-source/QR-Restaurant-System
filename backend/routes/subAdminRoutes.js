
const express = require("express");
const router = express.Router();

const subAdminController = require("../controllers/subAdminController");
const SubAdmin = require("../models/SubAdmin");

const protectSuperAdmin = require("../middleware/authMiddleware");
const protectSubAdmin = require("../middleware/subAdminAuthMiddleware");

// =====================================
// VALIDATE IMPORTS
// =====================================

if (typeof protectSuperAdmin !== "function") {
  throw new Error("Invalid Super Admin authentication middleware export");
}

if (typeof protectSubAdmin !== "function") {
  throw new Error("Invalid Sub Admin authentication middleware export");
}

const requiredMethods = [
  "loginSubAdmin",
  "createSubAdmin",
  "getAllSubAdmins",
  "getSubAdminById",
  "updateSubAdmin",
  "updateSubAdminStatus",
  "deleteSubAdmin",
];

requiredMethods.forEach((method) => {
  if (typeof subAdminController[method] !== "function") {
    throw new Error(
      `Missing controller method: ${method} in subAdminController.js`
    );
  }
});

// =====================================
// SUB ADMIN LOGIN (PUBLIC)
// =====================================

router.post("/login", subAdminController.loginSubAdmin);

// =====================================
// SUB ADMIN PROFILE
// =====================================

router.get("/profile", protectSubAdmin, async (req, res) => {
  try {
    const subAdminId = req.subAdmin?.id;

    if (!subAdminId) {
      return res.status(401).json({
        success: false,
        message: "Invalid Sub Admin authentication",
      });
    }

    const subAdmin = await SubAdmin.findById(subAdminId)
      .select("-password")
      .populate("restaurant", "restaurantName email");

    if (!subAdmin) {
      return res.status(404).json({
        success: false,
        message: "Sub Admin not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Sub Admin profile fetched successfully",
      subAdmin,
    });
  } catch (error) {
    console.error("Get Sub Admin Profile Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch Sub Admin profile",
    });
  }
});

// =====================================
// SUPER ADMIN PROTECTED ROUTES
// =====================================

router.use(protectSuperAdmin);

// =====================================
// CREATE SUB ADMIN
// POST /api/sub-admins
// =====================================

router.post("/", subAdminController.createSubAdmin);

// =====================================
// GET ALL SUB ADMINS
// GET /api/sub-admins
// =====================================

router.get("/", subAdminController.getAllSubAdmins);

// =====================================
// GET SUB ADMIN BY ID
// GET /api/sub-admins/:id
// =====================================

router.get("/:id", subAdminController.getSubAdminById);

// =====================================
// UPDATE SUB ADMIN
// PUT /api/sub-admins/:id
// =====================================

router.put("/:id", subAdminController.updateSubAdmin);

// =====================================
// UPDATE SUB ADMIN STATUS
// PATCH /api/sub-admins/:id/status
// =====================================

router.patch("/:id/status", subAdminController.updateSubAdminStatus);

// =====================================
// DELETE SUB ADMIN
// DELETE /api/sub-admins/:id
// =====================================

router.delete("/:id", subAdminController.deleteSubAdmin);

// =====================================
// EXPORT ROUTER
// =====================================

module.exports = router;
