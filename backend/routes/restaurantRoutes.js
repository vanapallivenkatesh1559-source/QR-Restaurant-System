
const express = require("express");
const router = express.Router();

const restaurantController = require("../controllers/restaurantController");
const protectSuperAdmin = require("../middleware/authMiddleware");

// Validate middleware
if (typeof protectSuperAdmin !== "function") {
  throw new Error("Super Admin middleware is not exported correctly");
}

// Validate controller functions
const requiredFunctions = [
  "createRestaurant",
  "getAllRestaurants",
  "getRestaurantById",
  "updateRestaurant",
  "updateRestaurantStatus",
  "deleteRestaurant",
];

requiredFunctions.forEach((functionName) => {
  if (typeof restaurantController[functionName] !== "function") {
    throw new Error(
      `Restaurant controller function missing: ${functionName}`
    );
  }
});

// Protect all restaurant routes
router.use(protectSuperAdmin);

// Restaurant CRUD routes
router.post("/", restaurantController.createRestaurant);
router.get("/", restaurantController.getAllRestaurants);
router.get("/:id", restaurantController.getRestaurantById);
router.put("/:id", restaurantController.updateRestaurant);
router.patch("/:id/status", restaurantController.updateRestaurantStatus);
router.delete("/:id", restaurantController.deleteRestaurant);

module.exports = router;
