const express = require("express");

const {
  getAll,
  create,
  update,
  remove,
} = require("../controllers/foodCatalogController");
const protectSuperAdmin = require("../middleware/authMiddleware");
const protectSubAdmin = require("../middleware/subAdminAuthMiddleware");

const router = express.Router();

router.get("/:resource/super-admin", protectSuperAdmin, getAll);
router.post("/:resource/super-admin", protectSuperAdmin, create);
router.put("/:resource/super-admin/:id", protectSuperAdmin, update);
router.delete("/:resource/super-admin/:id", protectSuperAdmin, remove);

router.get("/:resource", protectSubAdmin, getAll);
router.post("/:resource", protectSubAdmin, create);
router.put("/:resource/:id", protectSubAdmin, update);
router.delete("/:resource/:id", protectSubAdmin, remove);

module.exports = router;
