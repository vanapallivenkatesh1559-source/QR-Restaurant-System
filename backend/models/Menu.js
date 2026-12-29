
const mongoose = require("mongoose");

const menuSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    category: {
      type: String,
      default: "",
      trim: true,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    image: {
      type: String,
      default: "",
    },

    isAvailable: {
      type: Boolean,
      default: true,
    },

    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      index: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    createdByRole: {
      type: String,
      enum: ["super_admin", "sub_admin"],
      default: "sub_admin",
    },
  },
  {
    timestamps: true,
  }
);

menuSchema.index({ restaurant: 1, createdAt: -1 });

const Menu =
  mongoose.models.Menu ||
  mongoose.model("Menu", menuSchema);

module.exports = Menu;
