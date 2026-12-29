const assert = require("node:assert/strict");
const test = require("node:test");

const Order = require("../models/Order");
const Menu = require("../models/Menu");
const QRCode = require("../models/QRCode");
const Restaurant = require("../models/Restaurant");
const Table = require("../models/Table");
const qrCodeController = require("../controllers/qrCodeController");
const orderController = require("../controllers/orderController");
const razorpayService = require("../services/razorpayService");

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

test("creates an Online order as Pending and returns the Razorpay order", async () => {
  const originals = {
    qrFindOne: QRCode.findOne,
    restaurantFindOne: Restaurant.findOne,
    tableFindOne: Table.findOne,
    menuFind: Menu.find,
    orderCreate: Order.create,
    isConfigured: razorpayService.isConfigured,
    createOrder: razorpayService.createOrder,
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
  let createdOrder;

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
    createdOrder = data;
    return {
      ...data,
      _id: "507f1f77bcf86cd799439015",
      createdAt: new Date("2026-12-28T00:00:00.000Z"),
      save: async () => {},
    };
  };
  razorpayService.isConfigured = () => true;
  razorpayService.createOrder = async (data) => ({
    id: "order_test",
    amount: data.amount,
    currency: "INR",
  });

  try {
    const response = createResponse();
    await qrCodeController.createQROrder(
      {
        params: { token: "a".repeat(64) },
        body: {
          customerName: "Test Customer",
          phone: "9876543210",
          items: [{ menuItem: menu._id, quantity: 1 }],
          paymentMethod: "Online",
        },
      },
      response
    );

    assert.equal(response.statusCode, 201);
    assert.equal(createdOrder.paymentMethod, "Online");
    assert.equal(createdOrder.paymentStatus, "Pending");
    assert.equal(createdOrder.razorpayOrderId, "order_test");
    assert.equal(response.body.razorpay.orderId, "order_test");
  } finally {
    QRCode.findOne = originals.qrFindOne;
    Restaurant.findOne = originals.restaurantFindOne;
    Table.findOne = originals.tableFindOne;
    Menu.find = originals.menuFind;
    Order.create = originals.orderCreate;
    razorpayService.isConfigured = originals.isConfigured;
    razorpayService.createOrder = originals.createOrder;
  }
});

test("marks an online order Paid only when Razorpay reports a captured payment", async () => {
  const originals = {
    qrFindOne: QRCode.findOne,
    orderFindOne: Order.findOne,
    verifyCheckoutSignature: razorpayService.verifyCheckoutSignature,
    fetchPayment: razorpayService.fetchPayment,
  };
  const order = {
    orderId: "ORD-test",
    restaurant: "507f1f77bcf86cd799439011",
    paymentMethod: "Online",
    paymentStatus: "Pending",
    razorpayOrderId: "order_test",
    total: 250,
    save: async function save() {
      this.saved = true;
    },
  };

  QRCode.findOne = async () => ({
    restaurant: "507f1f77bcf86cd799439011",
  });
  Order.findOne = async () => order;
  razorpayService.verifyCheckoutSignature = () => true;
  razorpayService.fetchPayment = async () => ({
    id: "payment_test",
    order_id: "order_test",
    amount: 25000,
    currency: "INR",
    status: "captured",
  });

  try {
    const response = createResponse();
    await qrCodeController.verifyQROrderPayment(
      {
        params: {
          token: "a".repeat(64),
          orderId: "507f1f77bcf86cd799439015",
        },
        body: {
          razorpay_order_id: "order_test",
          razorpay_payment_id: "payment_test",
          razorpay_signature: "verified",
        },
      },
      response
    );

    assert.equal(response.statusCode, 200);
    assert.equal(order.paymentStatus, "Paid");
    assert.equal(order.razorpayPaymentId, "payment_test");
    assert.equal(order.saved, true);
  } finally {
    QRCode.findOne = originals.qrFindOne;
    Order.findOne = originals.orderFindOne;
    razorpayService.verifyCheckoutSignature =
      originals.verifyCheckoutSignature;
    razorpayService.fetchPayment = originals.fetchPayment;
  }
});

test("keeps an authorized but uncaptured payment Pending", async () => {
  const originals = {
    qrFindOne: QRCode.findOne,
    orderFindOne: Order.findOne,
    verifyCheckoutSignature: razorpayService.verifyCheckoutSignature,
    fetchPayment: razorpayService.fetchPayment,
  };
  const order = {
    restaurant: "507f1f77bcf86cd799439011",
    paymentMethod: "Online",
    paymentStatus: "Pending",
    razorpayOrderId: "order_test",
    total: 250,
    save: async function save() {
      this.saved = true;
    },
  };

  QRCode.findOne = async () => ({
    restaurant: "507f1f77bcf86cd799439011",
  });
  Order.findOne = async () => order;
  razorpayService.verifyCheckoutSignature = () => true;
  razorpayService.fetchPayment = async () => ({
    id: "payment_test",
    order_id: "order_test",
    amount: 25000,
    currency: "INR",
    status: "authorized",
  });

  try {
    const response = createResponse();
    await qrCodeController.verifyQROrderPayment(
      {
        params: {
          token: "a".repeat(64),
          orderId: "507f1f77bcf86cd799439015",
        },
        body: {
          razorpay_order_id: "order_test",
          razorpay_payment_id: "payment_test",
          razorpay_signature: "verified",
        },
      },
      response
    );

    assert.equal(response.statusCode, 202);
    assert.equal(order.paymentStatus, "Pending");
  } finally {
    QRCode.findOne = originals.qrFindOne;
    Order.findOne = originals.orderFindOne;
    razorpayService.verifyCheckoutSignature =
      originals.verifyCheckoutSignature;
    razorpayService.fetchPayment = originals.fetchPayment;
  }
});

test("does not allow admins to manually mark an online order Paid", async () => {
  const originalFindOne = Order.findOne;
  const order = {
    paymentMethod: "Online",
    paymentStatus: "Pending",
    save: async () => {
      throw new Error("Online payment should not be changed manually.");
    },
  };
  Order.findOne = async () => order;

  try {
    const response = createResponse();
    await orderController.updateAllPaymentStatus(
      {
        params: { id: "507f1f77bcf86cd799439015" },
        body: { paymentStatus: "Paid" },
      },
      response
    );

    assert.equal(response.statusCode, 409);
    assert.equal(order.paymentStatus, "Pending");
  } finally {
    Order.findOne = originalFindOne;
  }
});

test("does not allow an unpaid online order to enter kitchen preparation", async () => {
  const originals = {
    findById: Order.findById,
    findOne: Order.findOne,
  };
  const order = {
    paymentMethod: "Online",
    paymentStatus: "Pending",
    status: "Pending",
    save: async () => {
      throw new Error("Unpaid order status should not change.");
    },
  };
  Order.findById = async () => order;
  Order.findOne = async () => order;

  try {
    const superAdminResponse = createResponse();
    await orderController.updateAllOrderStatus(
      {
        params: { id: "507f1f77bcf86cd799439015" },
        body: { status: "Preparing" },
      },
      superAdminResponse
    );

    const subAdminResponse = createResponse();
    await orderController.updateOrderStatus(
      {
        params: { id: "507f1f77bcf86cd799439015" },
        body: { status: "Preparing" },
        subAdmin: { restaurantId: "507f1f77bcf86cd799439011" },
      },
      subAdminResponse
    );

    assert.equal(superAdminResponse.statusCode, 409);
    assert.equal(subAdminResponse.statusCode, 409);
    assert.equal(order.status, "Pending");
  } finally {
    Order.findById = originals.findById;
    Order.findOne = originals.findOne;
  }
});
