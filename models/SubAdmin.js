
const mongoose = require("mongoose");

const subAdminSchema = new mongoose.Schema(
  {
    // Sub Admin Name
    name: {
      type: String,
      required: [true, "Sub Admin name is required"],
      trim: true,
    },

    // Email Address
    email: {
      type: String,
      required: [true, "Email address is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },

    // Phone Number
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
    },

    // Hashed Password
    password: {
      type: String,
      required: [true, "Password is required"],
      select: false,
    },

    // Assigned Restaurant
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: [true, "Restaurant is required"],
    },

    // Account Role
    role: {
      type: String,
      enum: ["sub_admin"],
      default: "sub_admin",
    },

    // Account Status
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },

    // Super Admin Who Created This Account
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SuperAdmin",
      required: [true, "Created by Super Admin is required"],
    },
  },
  {
    timestamps: true,
  }
);

// Prevent model recompilation errors
const SubAdmin =
  mongoose.models.SubAdmin ||
  mongoose.model("SubAdmin", subAdminSchema);

module.exports = SubAdmin;
