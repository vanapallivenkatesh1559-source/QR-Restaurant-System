
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const SubAdmin = require("../models/SubAdmin");
const Restaurant = require("../models/Restaurant");

// ==========================================
// HELPERS
// ==========================================

const isValidId = (id) => mongoose.isValidObjectId(id);

const normalizeEmail = (email) =>
  String(email || "").trim().toLowerCase();

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const publicFields = "-password";

// ==========================================
// CREATE SUB ADMIN
// ==========================================

const createSubAdmin = async (req, res) => {
  try {
    const { name, email, phone, password, restaurant } = req.body;

    if (!name || !email || !phone || !password || !restaurant) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    const createdBy = req.admin?.id || req.admin?._id;

    if (!createdBy || !isValidId(createdBy)) {
      return res.status(401).json({
        success: false,
        message: "Valid Super Admin authentication is required",
      });
    }

    const normalizedName = String(name).trim();
    const normalizedEmail = normalizeEmail(email);
    const normalizedPhone = String(phone).trim();

    if (!normalizedName || !normalizedPhone) {
      return res.status(400).json({
        success: false,
        message: "Name and phone cannot be empty",
      });
    }

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Invalid email address",
      });
    }

    if (String(password).length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters",
      });
    }

    if (!isValidId(restaurant)) {
      return res.status(400).json({
        success: false,
        message: "Invalid restaurant ID",
      });
    }

    const [existingAdmin, restaurantExists] = await Promise.all([
      SubAdmin.findOne({ email: normalizedEmail }),
      Restaurant.findOne({
        _id: restaurant,
        status: "active",
      }),
    ]);

    if (existingAdmin) {
      return res.status(409).json({
        success: false,
        message: "Sub Admin email already exists",
      });
    }

    if (!restaurantExists) {
      return res.status(404).json({
        success: false,
        message: "Active restaurant not found",
      });
    }

    const hashedPassword = await bcrypt.hash(String(password), 12);

    const subAdmin = await SubAdmin.create({
      name: normalizedName,
      email: normalizedEmail,
      phone: normalizedPhone,
      password: hashedPassword,
      restaurant: restaurantExists._id,
      role: "sub_admin",
      status: "active",
      createdBy,
    });

    return res.status(201).json({
      success: true,
      message: "Sub Admin created successfully",
      subAdmin: {
        id: subAdmin._id,
        name: subAdmin.name,
        email: subAdmin.email,
        phone: subAdmin.phone,
        restaurant: subAdmin.restaurant,
        role: subAdmin.role,
        status: subAdmin.status,
      },
    });
  } catch (error) {
    console.error("Create Sub Admin Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Sub Admin email already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create Sub Admin",
    });
  }
};

// ==========================================
// GET ALL SUB ADMINS
// ==========================================

const getAllSubAdmins = async (req, res) => {
  try {
    const subAdmins = await SubAdmin.find()
      .select(publicFields)
      .populate("restaurant", "restaurantName email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: subAdmins.length,
      subAdmins,
    });
  } catch (error) {
    console.error("Get Sub Admins Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch Sub Admins",
    });
  }
};

// ==========================================
// GET SUB ADMIN BY ID
// ==========================================

const getSubAdminById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Sub Admin ID",
      });
    }

    const subAdmin = await SubAdmin.findById(id)
      .select(publicFields)
      .populate("restaurant", "restaurantName email");

    if (!subAdmin) {
      return res.status(404).json({
        success: false,
        message: "Sub Admin not found",
      });
    }

    return res.status(200).json({
      success: true,
      subAdmin,
    });
  } catch (error) {
    console.error("Get Sub Admin Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch Sub Admin",
    });
  }
};

// ==========================================
// UPDATE SUB ADMIN
// ==========================================

const updateSubAdmin = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Sub Admin ID",
      });
    }

    const allowedFields = ["name", "email", "phone", "restaurant"];
    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid update fields provided",
      });
    }

    if (updates.name !== undefined) {
      updates.name = String(updates.name).trim();

      if (!updates.name) {
        return res.status(400).json({
          success: false,
          message: "Name cannot be empty",
        });
      }
    }

    if (updates.email !== undefined) {
      updates.email = normalizeEmail(updates.email);

      if (!emailRegex.test(updates.email)) {
        return res.status(400).json({
          success: false,
          message: "Invalid email address",
        });
      }

      const duplicate = await SubAdmin.findOne({
        email: updates.email,
        _id: { $ne: id },
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Email already belongs to another Sub Admin",
        });
      }
    }

    if (updates.phone !== undefined) {
      updates.phone = String(updates.phone).trim();

      if (!updates.phone) {
        return res.status(400).json({
          success: false,
          message: "Phone cannot be empty",
        });
      }
    }

    if (updates.restaurant !== undefined) {
      if (!isValidId(updates.restaurant)) {
        return res.status(400).json({
          success: false,
          message: "Invalid restaurant ID",
        });
      }

      const restaurantExists = await Restaurant.findOne({
        _id: updates.restaurant,
        status: "active",
      });

      if (!restaurantExists) {
        return res.status(404).json({
          success: false,
          message: "Active restaurant not found",
        });
      }

      updates.restaurant = restaurantExists._id;
    }

    const subAdmin = await SubAdmin.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    )
      .select(publicFields)
      .populate("restaurant", "restaurantName email");

    if (!subAdmin) {
      return res.status(404).json({
        success: false,
        message: "Sub Admin not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Sub Admin updated successfully",
      subAdmin,
    });
  } catch (error) {
    console.error("Update Sub Admin Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update Sub Admin",
    });
  }
};

// ==========================================
// UPDATE SUB ADMIN STATUS
// ==========================================

const updateSubAdminStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Sub Admin ID",
      });
    }

    if (!["active", "inactive"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be active or inactive",
      });
    }

    const subAdmin = await SubAdmin.findByIdAndUpdate(
      id,
      { $set: { status } },
      { new: true, runValidators: true }
    )
      .select(publicFields)
      .populate("restaurant", "restaurantName email");

    if (!subAdmin) {
      return res.status(404).json({
        success: false,
        message: "Sub Admin not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Sub Admin status updated successfully",
      subAdmin,
    });
  } catch (error) {
    console.error("Update Sub Admin Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update Sub Admin status",
    });
  }
};

// ==========================================
// DELETE SUB ADMIN
// ==========================================

const deleteSubAdmin = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Sub Admin ID",
      });
    }

    const subAdmin = await SubAdmin.findByIdAndDelete(id);

    if (!subAdmin) {
      return res.status(404).json({
        success: false,
        message: "Sub Admin not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Sub Admin deleted successfully",
    });
  } catch (error) {
    console.error("Delete Sub Admin Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete Sub Admin",
    });
  }
};

// ==========================================
// SUB ADMIN LOGIN
// ==========================================

const loginSubAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Authentication configuration error",
      });
    }

    const normalizedEmail = normalizeEmail(email);

    const subAdmin = await SubAdmin.findOne({
      email: normalizedEmail,
    }).select("+password");

    if (!subAdmin) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (subAdmin.status !== "active") {
      return res.status(403).json({
        success: false,
        message: "Your Sub Admin account is inactive",
      });
    }

    const passwordMatch = await bcrypt.compare(
      String(password),
      subAdmin.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const restaurant = await Restaurant.findOne({
      _id: subAdmin.restaurant,
      status: "active",
    });

    if (!restaurant) {
      return res.status(403).json({
        success: false,
        message: "Assigned restaurant is inactive or unavailable",
      });
    }

    const token = jwt.sign(
      {
        id: String(subAdmin._id),
        role: "sub_admin",
        restaurantId: String(restaurant._id),
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.status(200).json({
      success: true,
      message: "Sub Admin login successful",
      token,
      subAdmin: {
        id: subAdmin._id,
        name: subAdmin.name,
        email: subAdmin.email,
        phone: subAdmin.phone,
        role: "sub_admin",
        restaurant: {
          id: restaurant._id,
          restaurantName: restaurant.restaurantName,
        },
      },
    });
  } catch (error) {
    console.error("Sub Admin Login Error:", error);

    return res.status(500).json({
      success: false,
      message: "Sub Admin login failed",
    });
  }
};

// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
  createSubAdmin,
  getAllSubAdmins,
  getSubAdminById,
  updateSubAdmin,
  updateSubAdminStatus,
  deleteSubAdmin,
  loginSubAdmin,
};
