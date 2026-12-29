
const mongoose = require("mongoose");
const Order = require("../models/Order");
const Restaurant = require("../models/Restaurant");

// ==========================================
// HELPERS
// ==========================================

const generateOrderId = () =>
  `ORD-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

const isValidId = (id) => mongoose.isValidObjectId(id);

const allowedStatuses = [
  "Pending",
  "Preparing",
  "Ready",
  "Completed",
  "Cancelled",
];

const allowedPayments = ["COD", "Cash", "UPI"];

// ==========================================
// CREATE CUSTOMER ORDER
// ==========================================

exports.createOrder = async (req, res) => {
  try {
    const {
      restaurant,
      customerName,
      customer,
      phone,
      notes,
      tableNumber,
      table,
      items,
      paymentMethod,
      orderType,
    } = req.body;

    const name =
      customerName ||
      (typeof customer === "string" ? customer : "");

    if (!restaurant || !isValidId(restaurant)) {
      return res.status(400).json({
        success: false,
        message: "Valid restaurant ID is required",
      });
    }

    if (
      !name ||
      !phone ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Customer details and order items are required",
      });
    }

    if (paymentMethod === "Online") {
      return res.status(400).json({
        success: false,
        message: "Online payment is only available through QR checkout.",
      });
    }

    const restaurantExists = await Restaurant.findOne({
      _id: restaurant,
      status: "active",
    });

    if (!restaurantExists) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found or inactive",
      });
    }

    const normalizedItems = items.map((item) => ({
      menuItem: item.id || item.menuItem || null,
      name: item.name,
      quantity: Number(item.quantity),
      price: Number(item.price),
    }));

    const invalidItems = normalizedItems.some(
      (item) =>
        !item.name ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        !Number.isFinite(item.price) ||
        item.price < 0
    );

    if (invalidItems) {
      return res.status(400).json({
        success: false,
        message: "Invalid order item details",
      });
    }

    const total = normalizedItems.reduce(
      (sum, item) => sum + item.quantity * item.price,
      0
    );

    const order = await Order.create({
      orderId: generateOrderId(),
      restaurant: restaurantExists._id,
      customerName: String(name).trim(),
      phone: String(phone).trim(),
      notes: notes || "",
      tableNumber: tableNumber || table || "N/A",
      items: normalizedItems,
      total,
      paymentMethod: allowedPayments.includes(paymentMethod)
        ? paymentMethod
        : "COD",
      paymentStatus: "Pending",
      status: "Pending",
      orderType: orderType || "Dine In",
    });

    return res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order,
    });
  } catch (error) {
    console.error("Create Order Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create order",
      error: error.message,
    });
  }
};

// ==========================================
// GET RESTAURANT ORDERS (SUB ADMIN)
// ==========================================

exports.getRestaurantOrders = async (req, res) => {
  try {
    const restaurantId =
      req.subAdmin?.restaurantId ||
      req.subAdmin?.restaurant?._id ||
      req.subAdmin?.restaurant;

    if (!restaurantId || !isValidId(restaurantId)) {
      return res.status(400).json({
        success: false,
        message: "Valid restaurant ID not found in Sub Admin token",
      });
    }

    const orders = await Order.find({
      restaurant: restaurantId,
    })
      .populate("restaurant", "restaurantName name")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error("Get Restaurant Orders Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch restaurant orders",
      error: error.message,
    });
  }
};

// ==========================================
// UPDATE ORDER STATUS (SUB ADMIN)
// ==========================================

exports.updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status",
        allowedStatuses,
      });
    }

    const restaurantId =
      req.subAdmin?.restaurantId ||
      req.subAdmin?.restaurant?._id ||
      req.subAdmin?.restaurant;

    if (!restaurantId || !isValidId(restaurantId)) {
      return res.status(400).json({
        success: false,
        message: "Valid restaurant ID missing from Sub Admin token",
      });
    }

    const orderId = req.params.id;

    if (!isValidId(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    const order = await Order.findOne({
      _id: orderId,
      restaurant: restaurantId,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found for this restaurant",
      });
    }

    if (
      order.paymentMethod === "Online" &&
      order.paymentStatus !== "Paid" &&
      !(order.paymentStatus === "Failed" && status === "Cancelled")
    ) {
      return res.status(409).json({
        success: false,
        message: "Online order cannot be prepared until payment is confirmed.",
      });
    }

    order.status = status;
    await order.save();

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully",
      order,
    });
  } catch (error) {
    console.error("Update Order Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update order status",
      error: error.message,
    });
  }
};

// ==========================================
// UPDATE ORDER STATUS (SUPER ADMIN)
// ==========================================

exports.updateAllOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const orderId = req.params.id;

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status",
        allowedStatuses,
      });
    }

    if (!isValidId(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (
      order.paymentMethod === "Online" &&
      order.paymentStatus !== "Paid" &&
      !(order.paymentStatus === "Failed" && status === "Cancelled")
    ) {
      return res.status(409).json({
        success: false,
        message: "Online order cannot be prepared until payment is confirmed.",
      });
    }

    order.status = status;
    await order.save();

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully",
      order,
    });
  } catch (error) {
    console.error("Super Admin Update Order Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update order status",
      error: error.message,
    });
  }
};

const updateOrderPaymentStatus = async (req, res, restaurantId = null) => {
  try {
    const { paymentStatus } = req.body;
    const orderId = req.params.id;

    if (paymentStatus !== "Paid") {
      return res.status(400).json({
        success: false,
        message: "Only a confirmed counter payment can be marked Paid.",
      });
    }

    if (!isValidId(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    const query = { _id: orderId };
    if (restaurantId) {
      if (!isValidId(restaurantId)) {
        return res.status(400).json({
          success: false,
          message: "Valid restaurant assignment required.",
        });
      }
      query.restaurant = restaurantId;
    }

    const order = await Order.findOne(query);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    if (!["COD", "Cash", "UPI"].includes(order.paymentMethod)) {
      return res.status(409).json({
        success: false,
        message: "Online payment status is controlled by Razorpay.",
      });
    }

    if (order.paymentStatus !== "Paid") {
      order.paymentStatus = "Paid";
      order.paidAt = new Date();
      await order.save();
    }

    return res.status(200).json({
      success: true,
      message: "Counter payment marked as Paid.",
      order,
    });
  } catch (error) {
    console.error("Update Payment Status Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update payment status.",
    });
  }
};

exports.updateRestaurantPaymentStatus = (req, res) => {
  const restaurantId =
    req.subAdmin?.restaurantId ||
    req.subAdmin?.restaurant?._id ||
    req.subAdmin?.restaurant;

  return updateOrderPaymentStatus(req, res, restaurantId);
};

exports.updateAllPaymentStatus = (req, res) =>
  updateOrderPaymentStatus(req, res);

// ==========================================
// GET ALL ORDERS (SUPER ADMIN)
// ==========================================

exports.getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("restaurant", "restaurantName email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error("Get All Orders Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch all orders",
      error: error.message,
    });
  }
};
