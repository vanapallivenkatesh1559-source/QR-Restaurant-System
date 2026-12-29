
const Restaurant = require("../models/Restaurant");

// ==================================
// CREATE RESTAURANT
// ==================================
const createRestaurant = async (req, res) => {
  try {
    const {
      restaurantName,
      ownerName,
      email,
      phone,
      address,
      restaurantType,
      logo,
    } = req.body;

    if (!restaurantName || !ownerName || !email || !phone) {
      return res.status(400).json({
        success: false,
        message: "Restaurant name, owner name, email and phone are required",
      });
    }

    const restaurant = await Restaurant.create({
      restaurantName: restaurantName.trim(),
      ownerName: ownerName.trim(),
      email: email.trim().toLowerCase(),
      phone,
      address,
      restaurantType,
      logo,
      createdBy: req.admin.id,
    });

    return res.status(201).json({
      success: true,
      message: "Restaurant created successfully",
      restaurant,
    });
  } catch (error) {
    console.error("Create Restaurant Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ==================================
// GET ALL RESTAURANTS
// ==================================
const getAllRestaurants = async (req, res) => {
  try {
    const restaurants = await Restaurant.find().sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: restaurants.length,
      restaurants,
    });
  } catch (error) {
    console.error("Get Restaurants Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ==================================
// GET RESTAURANT BY ID
// ==================================
const getRestaurantById = async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found",
      });
    }

    return res.status(200).json({
      success: true,
      restaurant,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: "Invalid restaurant ID",
    });
  }
};

// ==================================
// UPDATE RESTAURANT
// ==================================
const updateRestaurant = async (req, res) => {
  try {
    const allowedFields = [
      "restaurantName",
      "ownerName",
      "email",
      "phone",
      "address",
      "restaurantType",
      "logo",
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (updates.email) {
      updates.email = updates.email.trim().toLowerCase();
    }

    if (updates.restaurantName) {
      updates.restaurantName = updates.restaurantName.trim();
    }

    if (updates.ownerName) {
      updates.ownerName = updates.ownerName.trim();
    }

    const restaurant = await Restaurant.findByIdAndUpdate(
      req.params.id,
      updates,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Restaurant updated successfully",
      restaurant,
    });
  } catch (error) {
    console.error("Update Restaurant Error:", error);

    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// ==================================
// UPDATE RESTAURANT STATUS
// ==================================
const updateRestaurantStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!["active", "inactive"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be active or inactive",
      });
    }

    const restaurant = await Restaurant.findByIdAndUpdate(
      req.params.id,
      { status },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Restaurant status updated successfully",
      restaurant,
    });
  } catch (error) {
    console.error("Update Status Error:", error);

    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// ==================================
// DELETE RESTAURANT
// ==================================
const deleteRestaurant = async (req, res) => {
  try {
    const restaurant = await Restaurant.findByIdAndDelete(
      req.params.id
    );

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Restaurant deleted successfully",
    });
  } catch (error) {
    console.error("Delete Restaurant Error:", error);

    return res.status(400).json({
      success: false,
      message: "Invalid restaurant ID",
    });
  }
};

// ==================================
// EXPORT CONTROLLER FUNCTIONS
// ==================================
module.exports = {
  createRestaurant,
  getAllRestaurants,
  getRestaurantById,
  updateRestaurant,
  updateRestaurantStatus,
  deleteRestaurant,
};
