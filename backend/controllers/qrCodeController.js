
const crypto = require("crypto");
const mongoose = require("mongoose");
const QRCodeImage = require("qrcode");

// ==========================================
// IMPORT MODELS
// ==========================================

const QRCode = require("../models/QRCode");
const Table = require("../models/Table");
const Restaurant = require("../models/Restaurant");
const Menu = require("../models/Menu");
const Order = require("../models/Order");
const whatsappService = require("../services/whatsappService");
const razorpayService = require("../services/razorpayService");

// ==========================================
// HELPER FUNCTIONS
// ==========================================

const isValidId = (id) =>
  Boolean(id) && mongoose.isValidObjectId(id);

const getRestaurantId = (req) => {
  if (req.qrScope === "subAdmin") {
    const restaurant =
      req.subAdmin?.restaurantId ||
      req.subAdmin?.restaurant;

    return restaurant?._id || restaurant || null;
  }

  return req.body?.restaurantId || req.query?.restaurantId || null;
};

const getPublicMenuUrl = (token, restaurantId, tableNumber, req) => {
  const configuredUrl = process.env.FRONTEND_URL
    ?.split(",")[0]
    .trim();
  const baseUrl =
    configuredUrl || req.get("origin") || "http://localhost:5173";
  const menuUrl = new URL("/menu", baseUrl);

  menuUrl.searchParams.set("restaurant", String(restaurantId));
  menuUrl.searchParams.set("table", String(tableNumber || ""));
  menuUrl.searchParams.set("qr", token);

  return menuUrl.toString();
};

const generateToken = () =>
  crypto.randomBytes(32).toString("hex");

const generateOrderId = () =>
  `ORD-${Date.now()}-${crypto.randomInt(1000, 10000)}`;

const generateQRImage = async (url, width = 500) => {
  return QRCodeImage.toDataURL(url, {
    errorCorrectionLevel: "H",
    width,
    margin: 2,
  });
};

const sendWhatsAppOrderConfirmation = async (order) => {
  if (!order.whatsappOptIn) {
    return { status: "not_requested" };
  }

  if (order.whatsappNotificationStatus !== "pending") {
    return { status: order.whatsappNotificationStatus };
  }

  let result;
  try {
    result = await whatsappService.sendOrderConfirmation(order);
  } catch (error) {
    console.error(
      "Unexpected WhatsApp order confirmation error:",
      error.message
    );
    result = {
      status: "failed",
      errorCode: "unexpected_error",
    };
  }

  order.whatsappNotificationStatus = result.status;
  order.whatsappMessageId = result.messageId || "";
  order.whatsappNotificationErrorCode = result.errorCode || "";

  try {
    await order.save();
    return { status: result.status };
  } catch (error) {
    console.error(
      "Unable to save WhatsApp notification status for order:",
      error.message
    );
    order.whatsappNotificationStatus = "status_unavailable";
    return { status: "status_unavailable" };
  }
};

// ==========================================
// GENERATE QR CODE
// ==========================================

exports.generateQRCode = async (req, res) => {
  try {
    const restaurantId = getRestaurantId(req);
    const { tableId } = req.body;

    if (!isValidId(restaurantId)) {
      return res.status(400).json({
        success: false,
        message: "Valid restaurant ID is required.",
      });
    }

    if (!isValidId(tableId)) {
      return res.status(400).json({
        success: false,
        message: "Valid table ID is required.",
      });
    }

    const restaurant = await Restaurant.findById(restaurantId);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found.",
      });
    }

    const table = await Table.findOne({
      _id: tableId,
      restaurant: restaurantId,
    });

    if (!table) {
      return res.status(404).json({
        success: false,
        message: "Table not found in this restaurant.",
      });
    }

    if (["Inactive", "Maintenance"].includes(table.status)) {
      return res.status(400).json({
        success: false,
        message: "Cannot generate QR for an unavailable table.",
      });
    }

    // Generate unique QR token
    const token = generateToken();

    const menuUrl = getPublicMenuUrl(
      token,
      restaurant._id,
      table.tableNumber,
      req
    );

    const qrImage = await generateQRImage(menuUrl, 500);

    // One QR code per table.
    // Regeneration replaces the previous token.
    const qrRecord = await QRCode.findOneAndUpdate(
      {
        table: table._id,
      },
      {
        $set: {
          token,
          restaurant: restaurant._id,
          isActive: true,
          createdBy:
            req.qrScope === "subAdmin"
              ? req.subAdmin?._id || req.subAdmin?.id || null
              : req.admin?.id || req.admin?._id || null,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    return res.status(200).json({
      success: true,
      message: "QR code generated successfully.",
      qrCode: qrRecord,
      table,
      menuUrl,
      qrImage,
    });
  } catch (error) {
    console.error("Generate QR Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to generate QR code.",
    });
  }
};

// ==========================================
// GET ALL QR CODES
// ==========================================

exports.getQRCodes = async (req, res) => {
  try {
    const restaurantId = getRestaurantId(req);

    if (!isValidId(restaurantId)) {
      return res.status(400).json({
        success: false,
        message: "Valid restaurant ID is required.",
      });
    }

    const records = await QRCode.find({
      restaurant: restaurantId,
    })
      .populate(
        "table",
        "tableNumber capacity section status"
      )
      .populate(
        "restaurant",
        "restaurantName name"
      )
      .sort({ createdAt: -1 });

    const qrCodes = await Promise.all(
      records.map(async (record) => {
        const menuUrl = getPublicMenuUrl(
          record.token,
          record.restaurant?._id || record.restaurant,
          record.table?.tableNumber,
          req
        );

        const qrImage = await generateQRImage(menuUrl, 350);

        return {
          ...record.toObject(),
          menuUrl,
          qrImage,
        };
      })
    );

    return res.status(200).json({
      success: true,
      count: qrCodes.length,
      qrCodes,
    });
  } catch (error) {
    console.error("Get QR Codes Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to fetch QR codes.",
    });
  }
};

// ==========================================
// UPDATE QR CODE STATUS
// ==========================================

exports.updateQRStatus = async (req, res) => {
  try {
    const restaurantId = getRestaurantId(req);
    const { isActive } = req.body;
    const { id } = req.params;

    if (!isValidId(restaurantId)) {
      return res.status(400).json({
        success: false,
        message: "Valid restaurant ID is required.",
      });
    }

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid QR code ID.",
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false.",
      });
    }

    const qrCode = await QRCode.findOneAndUpdate(
      {
        _id: id,
        restaurant: restaurantId,
      },
      {
        $set: { isActive },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!qrCode) {
      return res.status(404).json({
        success: false,
        message: "QR code not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `QR code ${isActive ? "activated" : "deactivated"} successfully.`,
      qrCode,
    });
  } catch (error) {
    console.error("Update QR Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update QR code status.",
    });
  }
};

// ==========================================
// DELETE QR CODE
// ==========================================

exports.deleteQRCode = async (req, res) => {
  try {
    const restaurantId = getRestaurantId(req);
    const { id } = req.params;

    if (!isValidId(restaurantId)) {
      return res.status(400).json({
        success: false,
        message: "Valid restaurant ID is required.",
      });
    }

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid QR code ID.",
      });
    }

    const qrCode = await QRCode.findOneAndDelete({
      _id: id,
      restaurant: restaurantId,
    });

    if (!qrCode) {
      return res.status(404).json({
        success: false,
        message: "QR code not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "QR code deleted successfully.",
    });
  } catch (error) {
    console.error("Delete QR Code Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete QR code.",
    });
  }
};

// ==========================================
// GET PUBLIC CUSTOMER MENU
// ==========================================

exports.getPublicMenu = async (req, res) => {
  try {
    const { token } = req.params;

    if (!token || token.length !== 64) {
      return res.status(400).json({
        success: false,
        message: "Invalid QR token.",
      });
    }

    const qrCode = await QRCode.findOne({
      token,
      isActive: true,
    });

    if (!qrCode) {
      return res.status(404).json({
        success: false,
        message: "QR code is invalid or inactive.",
      });
    }

    const [restaurant, table] = await Promise.all([
      Restaurant.findById(qrCode.restaurant),
      Table.findOne({
        _id: qrCode.table,
        restaurant: qrCode.restaurant,
      }),
    ]);

    if (!restaurant || restaurant.status !== "active") {
      return res.status(404).json({
        success: false,
        message: "Restaurant is unavailable.",
      });
    }

    if (!table || ["Inactive", "Maintenance"].includes(table.status)) {
      return res.status(404).json({
        success: false,
        message: "Table is unavailable.",
      });
    }

    const menus = await Menu.find({
      restaurant: qrCode.restaurant,
      isAvailable: { $ne: false },
    })
      .select("name description category price image isAvailable")
      .sort({ category: 1, name: 1 });

    return res.status(200).json({
      success: true,
      restaurant: {
        id: restaurant._id,
        name:
          restaurant.restaurantName ||
          restaurant.name ||
          "Restaurant",
      },
      table: {
        id: table._id,
        tableNumber: table.tableNumber,
      },
      count: menus.length,
      menus,
    });
  } catch (error) {
    console.error("Public Menu Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load restaurant menu.",
    });
  }
};

exports.getPublicPaymentConfig = (req, res) => {
  return res.status(200).json({
    success: true,
    onlinePaymentEnabled: razorpayService.isConfigured(),
  });
};

// ==========================================
// CREATE CUSTOMER ORDER THROUGH QR
// ==========================================

exports.createQROrder = async (req, res) => {
  try {
    const { token } = req.params;

    const {
      customerName,
      phone,
      notes,
      items,
      paymentMethod,
      whatsappOptIn,
    } = req.body;
    const hasWhatsAppOptIn = whatsappOptIn === true;

    // Validate customer details
    if (
      typeof customerName !== "string" ||
      !customerName.trim() ||
      typeof phone !== "string" ||
      !phone.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Customer name and phone are required.",
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please add items to your order.",
      });
    }

    if (items.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Maximum 50 different items are allowed.",
      });
    }

    // Validate item IDs and quantities
    for (const item of items) {
      const menuItemId = item.menuItem || item.id;
      const quantity = Number(item.quantity);

      if (
        !isValidId(menuItemId) ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 99
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid menu item or quantity.",
        });
      }
    }

    // Find active QR code
    const qrCode = await QRCode.findOne({
      token,
      isActive: true,
    });

    if (!qrCode) {
      return res.status(404).json({
        success: false,
        message: "QR code is invalid or inactive.",
      });
    }

    // Verify restaurant and table
    const [restaurant, table] = await Promise.all([
      Restaurant.findOne({
        _id: qrCode.restaurant,
        status: "active",
      }),
      Table.findOne({
        _id: qrCode.table,
        restaurant: qrCode.restaurant,
      }),
    ]);

    if (
      !restaurant ||
      !table ||
      ["Inactive", "Maintenance"].includes(table.status)
    ) {
      return res.status(404).json({
        success: false,
        message: "Restaurant or table is unavailable.",
      });
    }

    // Extract requested menu item IDs
    const menuIds = items.map((item) =>
      String(item.menuItem || item.id)
    );

    // Prevent duplicate items in the same request
    if (new Set(menuIds).size !== menuIds.length) {
      return res.status(400).json({
        success: false,
        message: "Duplicate menu items are not allowed.",
      });
    }

    // Fetch actual menu items from MongoDB.
    // Never trust prices or names from the frontend.
    const menus = await Menu.find({
      _id: { $in: menuIds },
      restaurant: qrCode.restaurant,
      isAvailable: { $ne: false },
    });

    if (menus.length !== menuIds.length) {
      return res.status(400).json({
        success: false,
        message: "One or more menu items are unavailable.",
      });
    }

    const menuMap = new Map(
      menus.map((menu) => [String(menu._id), menu])
    );

    // Build trusted order items
    const normalizedItems = items.map((item) => {
      const id = String(item.menuItem || item.id);
      const menu = menuMap.get(id);

      return {
        menuItem: menu._id,
        name: menu.name,
        quantity: Number(item.quantity),
        price: menu.price,
      };
    });

    // Calculate total using database prices
    const total = Math.round(
      (normalizedItems.reduce(
        (sum, item) => sum + item.quantity * item.price,
        0
      ) +
        Number.EPSILON) *
        100
    ) / 100;

    if (!Number.isFinite(total) || total < 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid order total.",
      });
    }

    const validPaymentMethods = ["COD", "Cash", "Online"];

    if (!validPaymentMethods.includes(paymentMethod || "COD")) {
      return res.status(400).json({
        success: false,
        message: "Unsupported payment method.",
      });
    }

    const selectedPaymentMethod = paymentMethod || "COD";
    const orderId = generateOrderId();
    let razorpayOrder = null;

    if (selectedPaymentMethod === "Online") {
      if (!razorpayService.isConfigured()) {
        return res.status(503).json({
          success: false,
          message: "Online payments are not configured yet.",
        });
      }

      const amountInPaise = Math.round((total + Number.EPSILON) * 100);
      if (!Number.isSafeInteger(amountInPaise) || amountInPaise <= 0) {
        return res.status(400).json({
          success: false,
          message: "Order total is not valid for online payment.",
        });
      }

      try {
        razorpayOrder = await razorpayService.createOrder({
          amount: amountInPaise,
          receipt: orderId,
          notes: {
            restaurantId: String(restaurant._id),
            tableNumber: String(table.tableNumber),
          },
        });
      } catch (error) {
        console.error(
          "Razorpay order creation failed:",
          error.response?.data?.error?.description || error.message
        );
        return res.status(502).json({
          success: false,
          message: "Unable to start online payment. Please try again.",
        });
      }

      if (
        !razorpayOrder?.id ||
        razorpayOrder.amount !== amountInPaise ||
        razorpayOrder.currency !== "INR"
      ) {
        console.error("Razorpay returned an invalid order response.");
        return res.status(502).json({
          success: false,
          message: "Payment provider returned an invalid order.",
        });
      }
    }

    // Save order in MongoDB
    const order = await Order.create({
      orderId,
      restaurant: restaurant._id,
      customerName: customerName.trim(),
      phone: phone.trim(),
      notes: typeof notes === "string" ? notes.trim() : "",
      tableNumber: table.tableNumber,
      items: normalizedItems,
      total,
      paymentMethod: selectedPaymentMethod,
      paymentStatus: "Pending",
      paymentProvider:
        selectedPaymentMethod === "Online" ? "razorpay" : "",
      razorpayOrderId: razorpayOrder?.id || "",
      status: "Pending",
      orderType: "Dine In",
      whatsappOptIn: hasWhatsAppOptIn,
      whatsappOptInAt: hasWhatsAppOptIn ? new Date() : null,
      whatsappNotificationStatus: hasWhatsAppOptIn
        ? "pending"
        : "not_requested",
    });

    // Update table status after successful order creation
    if (table.status === "Available") {
      table.status = "Occupied";
      await table.save();
    }

    let whatsappNotification = {
      status: order.whatsappNotificationStatus,
    };

    if (
      hasWhatsAppOptIn &&
      selectedPaymentMethod !== "Online"
    ) {
      whatsappNotification =
        await sendWhatsAppOrderConfirmation(order);
    }

    return res.status(201).json({
      success: true,
      message: "Order placed successfully.",
      order: {
        id: order._id,
        orderId: order.orderId,
        restaurantName:
          restaurant.restaurantName || restaurant.name || "Restaurant",
        customerName: order.customerName,
        phone: order.phone,
        tableNumber: order.tableNumber,
        items: order.items,
        total: order.total,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        paymentProvider: order.paymentProvider,
        razorpayOrderId: order.razorpayOrderId,
        razorpayPaymentId: order.razorpayPaymentId,
        paidAt: order.paidAt,
        status: order.status,
        whatsappOptIn: order.whatsappOptIn,
        whatsappNotificationStatus: order.whatsappNotificationStatus,
        createdAt: order.createdAt,
      },
      razorpay: razorpayOrder
        ? {
          keyId: process.env.RAZORPAY_KEY_ID?.trim(),
            orderId: razorpayOrder.id,
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency,
          }
        : null,
      whatsappNotification,
    });
  } catch (error) {
    console.error("QR Customer Order Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to place order.",
    });
  }
};

exports.verifyQROrderPayment = async (req, res) => {
  try {
    const { token, orderId } = req.params;
    const {
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
      razorpay_signature: razorpaySignature,
    } = req.body;

    if (!token || token.length !== 64 || !isValidId(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid QR order payment request.",
      });
    }

    const qrCode = await QRCode.findOne({ token, isActive: true });
    if (!qrCode) {
      return res.status(404).json({
        success: false,
        message: "QR code is invalid or inactive.",
      });
    }

    const order = await Order.findOne({
      _id: orderId,
      restaurant: qrCode.restaurant,
      paymentMethod: "Online",
    });

    if (!order || !order.razorpayOrderId) {
      return res.status(404).json({
        success: false,
        message: "Online payment order not found.",
      });
    }

    if (razorpayOrderId !== order.razorpayOrderId) {
      return res.status(400).json({
        success: false,
        message: "Payment does not match this order.",
      });
    }

    if (
      order.paymentStatus === "Paid" &&
      order.razorpayPaymentId &&
      order.razorpayPaymentId !== razorpayPaymentId
    ) {
      return res.status(409).json({
        success: false,
        message: "This order already has a confirmed payment.",
      });
    }

    if (
      !razorpayService.verifyCheckoutSignature({
        orderId: razorpayOrderId,
        paymentId: razorpayPaymentId,
        signature: razorpaySignature,
      })
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment signature verification failed.",
      });
    }

    const payment = await razorpayService.fetchPayment(razorpayPaymentId);
    const expectedAmount = Math.round(
      (Number(order.total) + Number.EPSILON) * 100
    );

    if (
      payment.id !== razorpayPaymentId ||
      payment.order_id !== order.razorpayOrderId ||
      payment.amount !== expectedAmount ||
      payment.currency !== "INR"
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment details do not match the order.",
      });
    }

    order.razorpayPaymentId = payment.id;
    if (payment.status === "captured") {
      order.paymentStatus = "Paid";
      order.paidAt = new Date();
    } else if (payment.status === "failed") {
      order.paymentStatus = "Failed";
    }
    await order.save();

    if (order.paymentStatus !== "Paid") {
      return res.status(202).json({
        success: true,
        message: "Payment is not captured yet. Please wait for confirmation.",
        order,
      });
    }

    const whatsappNotification = order.whatsappOptIn
      ? await sendWhatsAppOrderConfirmation(order)
      : { status: "not_requested" };

    return res.status(200).json({
      success: true,
      message: "Payment verified successfully.",
      order,
      whatsappNotification,
    });
  } catch (error) {
    console.error("Razorpay Payment Verification Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to verify payment right now.",
    });
  }
};

exports.handleRazorpayWebhook = async (req, res) => {
  const signature = req.get("x-razorpay-signature");

  if (!process.env.RAZORPAY_WEBHOOK_SECRET?.trim()) {
    return res.status(503).json({
      success: false,
      message: "Razorpay webhook is not configured.",
    });
  }

  if (
    !razorpayService.verifyWebhookSignature(
      req.rawBody,
      signature
    )
  ) {
    return res.status(401).json({
      success: false,
      message: "Invalid Razorpay webhook signature.",
    });
  }

  const event = req.body?.event;
  if (!["payment.captured", "payment.failed"].includes(event)) {
    return res.status(200).json({ success: true });
  }

  try {
    const payment = req.body?.payload?.payment?.entity;
    if (!payment?.order_id || !payment?.id) {
      return res.status(400).json({
        success: false,
        message: "Razorpay webhook payment details are missing.",
      });
    }

    const order = await Order.findOne({
      razorpayOrderId: payment.order_id,
      paymentMethod: "Online",
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order for Razorpay payment was not found.",
      });
    }

    const expectedAmount = Math.round(
      (Number(order.total) + Number.EPSILON) * 100
    );
    if (
      payment.amount !== expectedAmount ||
      payment.currency !== "INR"
    ) {
      console.error(
        "Razorpay webhook amount or currency does not match order:",
        order.orderId
      );
      return res.status(400).json({
        success: false,
        message: "Razorpay webhook payment does not match the order.",
      });
    }

    if (event === "payment.captured") {
      if (
        order.paymentStatus === "Paid" &&
        order.razorpayPaymentId &&
        order.razorpayPaymentId !== payment.id
      ) {
        console.error(
          "Razorpay reported a second captured payment for order:",
          order.orderId
        );
        return res.status(409).json({
          success: false,
          message: "Order already has a different captured payment.",
        });
      }
      order.paymentStatus = "Paid";
      order.razorpayPaymentId = payment.id;
      order.paidAt = payment.created_at
        ? new Date(payment.created_at * 1000)
        : new Date();
    } else if (order.paymentStatus !== "Paid") {
      order.paymentStatus = "Failed";
      order.razorpayPaymentId = payment.id;
    }

    await order.save();
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("Razorpay Webhook Processing Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to process Razorpay webhook.",
    });
  }
};
