const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema(
  {
    menuItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Menu",
      default: null,
    },
    name: {
      type: String,
      trim: true,
      required: true,
    },
    quantity: {
      type: Number,
      min: 1,
      required: true,
    },
    price: {
      type: Number,
      min: 0,
      required: true,
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: true,
      trim: true,
    },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    notes: {
      type: String,
      default: "",
    },
    tableNumber: {
      type: String,
      default: "N/A",
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items) => items.length > 0,
        message: "An order must contain at least one item",
      },
    },
    total: {
      type: Number,
      min: 0,
      required: true,
    },
    paymentMethod: {
      type: String,
      default: "COD",
    },
    paymentStatus: {
      type: String,
      default: "Pending",
    },
    paymentProvider: {
      type: String,
      default: "",
    },
    razorpayOrderId: {
      type: String,
      default: "",
      trim: true,
    },
    razorpayPaymentId: {
      type: String,
      default: "",
      trim: true,
    },
    paidAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      default: "Pending",
    },
    orderType: {
      type: String,
      default: "Dine In",
    },
    whatsappOptIn: {
      type: Boolean,
      default: false,
    },
    whatsappOptInAt: {
      type: Date,
      default: null,
    },
    whatsappNotificationStatus: {
      type: String,
      enum: [
        "not_requested",
        "pending",
        "not_configured",
        "accepted",
        "failed",
        "status_unavailable",
      ],
      default: "not_requested",
    },
    whatsappMessageId: {
      type: String,
      default: "",
    },
    whatsappNotificationErrorCode: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.Order || mongoose.model("Order", orderSchema);
