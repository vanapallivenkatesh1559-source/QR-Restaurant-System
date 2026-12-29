const express = require("express");
const router = express.Router();

const reviewController = require("../controllers/reviewController");
const protectSuperAdmin = require("../middleware/authMiddleware");
const protectSubAdmin = require("../middleware/subAdminAuthMiddleware");

const superAdminScope = (req, res, next) => {
  req.reviewScope = "superAdmin";
  next();
};

const subAdminScope = (req, res, next) => {
  req.reviewScope = "subAdmin";
  next();
};

router.post("/", reviewController.submitReview);

router.get(
  "/super-admin",
  protectSuperAdmin,
  superAdminScope,
  reviewController.getReviews
);

router.patch(
  "/super-admin/:id/status",
  protectSuperAdmin,
  superAdminScope,
  reviewController.updateReviewStatus
);

router.delete(
  "/super-admin/:id",
  protectSuperAdmin,
  superAdminScope,
  reviewController.deleteReview
);

router.get(
  "/restaurant",
  protectSubAdmin,
  subAdminScope,
  reviewController.getReviews
);

router.patch(
  "/restaurant/:id/status",
  protectSubAdmin,
  subAdminScope,
  reviewController.updateReviewStatus
);

router.delete(
  "/restaurant/:id",
  protectSubAdmin,
  subAdminScope,
  reviewController.deleteReview
);

module.exports = router;
