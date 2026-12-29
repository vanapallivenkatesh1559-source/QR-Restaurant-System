
const express = require("express");
const router = express.Router();

const protectSubAdmin = require("../middleware/subAdminAuthMiddleware");

const {
  getDashboardSummary,
} = require("../controllers/subAdminDashboardController");

router.get("/summary", protectSubAdmin, getDashboardSummary);

module.exports = router;
