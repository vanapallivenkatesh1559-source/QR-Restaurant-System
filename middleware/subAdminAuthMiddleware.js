
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const SubAdmin = require("../models/SubAdmin");

const protectSubAdmin = async (req, res, next) => {
  try {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
      console.error("JWT_SECRET is missing.");

      return res.status(500).json({
        success: false,
        message: "Server authentication configuration error.",
      });
    }

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Sub Admin authentication token required.",
      });
    }

    const token = authHeader.slice(7).trim();

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication token is missing.",
      });
    }

    const decoded = jwt.verify(token, secret);

    if (decoded.role !== "sub_admin") {
      return res.status(403).json({
        success: false,
        message: "Sub Admin access only.",
      });
    }

    const subAdminId = decoded.id || decoded._id;

    if (!subAdminId || !mongoose.Types.ObjectId.isValid(subAdminId)) {
      return res.status(401).json({
        success: false,
        message: "Invalid Sub Admin ID in token.",
      });
    }

    // Fetch current Sub Admin and restaurant assignment
    const subAdmin = await SubAdmin.findById(subAdminId)
      .select("-password")
      .populate("restaurant", "restaurantName name");

    if (!subAdmin) {
      return res.status(401).json({
        success: false,
        message: "Sub Admin account not found.",
      });
    }

    if (subAdmin.status !== "active") {
      return res.status(403).json({
        success: false,
        message: "Your Sub Admin account is inactive.",
      });
    }

    const restaurantId =
      subAdmin.restaurant?._id || subAdmin.restaurant;

    if (!restaurantId) {
      return res.status(403).json({
        success: false,
        message: "No restaurant assigned to this Sub Admin.",
      });
    }

    req.subAdmin = {
      ...subAdmin.toObject(),
      _id: subAdmin._id,
      id: String(subAdmin._id),
      restaurant: subAdmin.restaurant,
      restaurantId: String(restaurantId),
    };

    return next();
  } catch (error) {
    console.error("Sub Admin Authentication Error:", error.message);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired Sub Admin token.",
    });
  }
};

module.exports = protectSubAdmin;
