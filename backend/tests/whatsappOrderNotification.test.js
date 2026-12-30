const assert = require("node:assert/strict");
const test = require("node:test");

const Order = require("../models/Order");
const Menu = require("../models/Menu");
const QRCode = require("../models/QRCode");
const Restaurant = require("../models/Restaurant");
const Table = require("../models/Table");
const whatsappService = require("../services/whatsappService");
const razorpayService = require("../services/razorpayService");
const qrCodeController = require("../controllers/qrCodeController");

const createResponse = () => ({
  statusCode: 200,
  body: null,
  status(statusCode) {
    this.statusCode = statusCode;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test("keeps a placed order successful when WhatsApp delivery fails", async () => {
  const originals = {
    qrFindOne: QRCode.findOne,
    restaurantFindOne: Restaurant.findOne,
    tableFindOne: Table.findOne,
    menuFind: Menu.find,
    orderCreate: Order.create,
    sendOrderConfirmation: whatsappService.sendOrderConfirmation,
  };
  const savedOrders = [];
  const table = {
    _id: "507f1f77bcf86cd799439013",
    tableNumber: "04",
    status: "Occupied",
  };
  const menu = {
    _id: "507f1f77bcf86cd799439014",
    name: "Chicken Biryani",
    price: 250,
  };
  let response;

  QRCode.findOne = async () => ({
    restaurant: "507f1f77bcf86cd799439011",
    table: table._id,
  });
  Restaurant.findOne = async () => ({
    _id: "507f1f77bcf86cd799439011",
    status: "active",
  });
  Table.findOne = async () => table;
  Menu.find = async () => [menu];
  Order.create = async (data) => {
    const order = {
      ...data,
      _id: "507f1f77bcf86cd799439015",
      createdAt: new Date("2026-12-28T00:00:00.000Z"),
      save: async function save() {
        savedOrders.push(this.whatsappNotificationStatus);
      },
    };
    return order;
  };
  whatsappService.sendOrderConfirmation = async () => ({
    status: "failed",
    errorCode: "request_failed",
  });

  try {
    response = {
      statusCode: 200,
      body: null,
      status(statusCode) {
        this.statusCode = statusCode;
        return this;
      },
      json(body) {
        this.body = body;
        return this;
      },
    };

    await qrCodeController.createQROrder(
      {
        params: { token: "a".repeat(64) },
        body: {
          customerName: "Test Customer",
          phone: "9876543210",
          whatsappOptIn: true,
          items: [{ menuItem: menu._id, quantity: 1 }],
        },
      },
      response
    );

    assert.equal(response.statusCode, 201);
    assert.equal(response.body.success, true);
    assert.equal(
      response.body.whatsappNotification.status,
      "failed"
    );
    assert.equal(
      response.body.order.whatsappNotificationStatus,
      "failed"
    );
    assert.deepEqual(savedOrders, ["failed"]);
  } finally {
    QRCode.findOne = originals.qrFindOne;
    Restaurant.findOne = originals.restaurantFindOne;
    Table.findOne = originals.tableFindOne;
    Menu.find = originals.menuFind;
    Order.create = originals.orderCreate;
    whatsappService.sendOrderConfirmation =
      originals.sendOrderConfirmation;
  }
});

test("sends an opted-in online order confirmation only after payment is captured", async () => {
  const originals = {
    qrFindOne: QRCode.findOne,
    restaurantFindOne: Restaurant.findOne,
    tableFindOne: Table.findOne,
    menuFind: Menu.find,
    orderCreate: Order.create,
    orderFindOne: Order.findOne,
    isRazorpayConfigured: razorpayService.isConfigured,
    createRazorpayOrder: razorpayService.createOrder,
    verifyCheckoutSignature: razorpayService.verifyCheckoutSignature,
    fetchPayment: razorpayService.fetchPayment,
    sendOrderConfirmation: whatsappService.sendOrderConfirmation,
  };
  const table = {
    _id: "507f1f77bcf86cd799439013",
    tableNumber: "04",
    status: "Occupied",
  };
  const menu = {
    _id: "507f1f77bcf86cd799439014",
    name: "Chicken Biryani",
    price: 250,
  };
  let order;
  let notificationCount = 0;

  QRCode.findOne = async () => ({
    restaurant: "507f1f77bcf86cd799439011",
    table: table._id,
  });
  Restaurant.findOne = async () => ({
    _id: "507f1f77bcf86cd799439011",
    status: "active",
  });
  Table.findOne = async () => table;
  Menu.find = async () => [menu];
  Order.create = async (data) => {
    order = {
      ...data,
      _id: "507f1f77bcf86cd799439015",
      createdAt: new Date("2026-12-28T00:00:00.000Z"),
      save: async () => {},
    };
    return order;
  };
  Order.findOne = async () => order;
  razorpayService.isConfigured = () => true;
  razorpayService.createOrder = async (data) => ({
    id: "order_test",
    amount: data.amount,
    currency: "INR",
  });
  razorpayService.verifyCheckoutSignature = () => true;
  razorpayService.fetchPayment = async () => ({
    id: "payment_test",
    order_id: "order_test",
    amount: 25000,
    currency: "INR",
    status: "captured",
  });
  whatsappService.sendOrderConfirmation = async () => {
    notificationCount += 1;
    return { status: "accepted", messageId: "wamid.test-message" };
  };

  try {
    const createResponseBody = createResponse();
    await qrCodeController.createQROrder(
      {
        params: { token: "a".repeat(64) },
        body: {
          customerName: "Test Customer",
          phone: "9876543210",
          whatsappOptIn: true,
          items: [{ menuItem: menu._id, quantity: 1 }],
          paymentMethod: "Online",
        },
      },
      createResponseBody
    );

    assert.equal(createResponseBody.statusCode, 201);
    assert.equal(
      createResponseBody.body.whatsappNotification.status,
      "pending"
    );
    assert.equal(notificationCount, 0);

    const verifyResponseBody = createResponse();
    await qrCodeController.verifyQROrderPayment(
      {
        params: {
          token: "a".repeat(64),
          orderId: order._id,
        },
        body: {
          razorpay_order_id: "order_test",
          razorpay_payment_id: "payment_test",
          razorpay_signature: "verified",
        },
      },
      verifyResponseBody
    );

    assert.equal(verifyResponseBody.statusCode, 200);
    assert.equal(verifyResponseBody.body.order.paymentStatus, "Paid");
    assert.equal(
      verifyResponseBody.body.whatsappNotification.status,
      "accepted"
    );
    assert.equal(
      verifyResponseBody.body.order.whatsappNotificationStatus,
      "accepted"
    );
    assert.equal(notificationCount, 1);
  } finally {
    QRCode.findOne = originals.qrFindOne;
    Restaurant.findOne = originals.restaurantFindOne;
    Table.findOne = originals.tableFindOne;
    Menu.find = originals.menuFind;
    Order.create = originals.orderCreate;
    Order.findOne = originals.orderFindOne;
    razorpayService.isConfigured = originals.isRazorpayConfigured;
    razorpayService.createOrder = originals.createRazorpayOrder;
    razorpayService.verifyCheckoutSignature =
      originals.verifyCheckoutSignature;
    razorpayService.fetchPayment = originals.fetchPayment;
    whatsappService.sendOrderConfirmation =
      originals.sendOrderConfirmation;
  }
});
