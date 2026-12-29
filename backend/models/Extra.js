const mongoose = require("mongoose");

const extraSchema = new mongoose.Schema(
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
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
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
      required: true,
    },
  },
  { timestamps: true }
);

extraSchema.index({ restaurant: 1, createdAt: -1 });

module.exports =
  mongoose.models.Extra ||
  mongoose.model("Extra", extraSchema);
