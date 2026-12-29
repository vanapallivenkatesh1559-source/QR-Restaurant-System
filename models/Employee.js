
const mongoose = require("mongoose");

const employeeSchema = new mongoose.Schema(
  {
    employeeId: {
      type: String,
      required: true,
      trim: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },

    phone: {
      type: String,
      trim: true,
      default: "",
    },

    role: {
      type: String,
      required: true,
      trim: true,
    },

    joiningDate: {
      type: Date,
      default: Date.now,
    },

    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
    },

    address: {
      type: String,
      trim: true,
      default: "",
    },

    salary: {
      type: Number,
      default: 0,
      min: 0,
    },

    notes: {
      type: String,
      default: "",
      trim: true,
    },

    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      index: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubAdmin",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

employeeSchema.index(
  { restaurant: 1, employeeId: 1 },
  { unique: true }
);

employeeSchema.index(
  { restaurant: 1, email: 1 },
  {
    unique: true,
    partialFilterExpression: { email: { $gt: "" } },
  }
);

employeeSchema.index(
  { restaurant: 1, phone: 1 },
  {
    unique: true,
    partialFilterExpression: { phone: { $gt: "" } },
  }
);

module.exports = mongoose.model("Employee", employeeSchema);
