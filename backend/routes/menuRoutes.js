
const express = require("express");
const router = express.Router();

const menuController = require("../controllers/menuController");

const protectSuperAdmin = require("../middleware/authMiddleware");
const protectSubAdmin = require("../middleware/subAdminAuthMiddleware");

if (typeof protectSuperAdmin !== "function") {
  throw new Error("Super Admin middleware export is invalid.");
}

if (typeof protectSubAdmin !== "function") {
  throw new Error("Sub Admin middleware export is invalid.");
}

// Super Admin routes
router.get(
  "/super-admin",
  protectSuperAdmin,
  menuController.getAllMenusSuperAdmin
);

router.post(
  "/super-admin/image",
  protectSuperAdmin,
  menuController.uploadMenuImage
);

router.post(
  "/super-admin",
  protectSuperAdmin,
  menuController.createMenuSuperAdmin
);

router.get(
  "/super-admin/:id",
  protectSuperAdmin,
  menuController.getMenuByIdSuperAdmin
);

router.put(
  "/super-admin/:id",
  protectSuperAdmin,
  menuController.updateMenuSuperAdmin
);

router.delete(
  "/super-admin/:id",
  protectSuperAdmin,
  menuController.deleteMenuSuperAdmin
);

// Sub Admin routes
router.use(protectSubAdmin);

router.post("/image", menuController.uploadMenuImage);
router.post("/", menuController.createMenu);
router.get("/", menuController.getAllMenus);
router.get("/:id", menuController.getMenuById);
router.put("/:id", menuController.updateMenu);
router.delete("/:id", menuController.deleteMenu);

module.exports = router;
