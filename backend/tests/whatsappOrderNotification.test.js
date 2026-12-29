const assert = require("node:assert/strict");
const test = require("node:test");

const Order = require("../models/Order");
const Menu = require("../models/Menu");
const QRCode = require("../models/QRCode");
const Restaurant = require("../models/Restaurant");
const Table = require("../models/Table");
const whatsappService = require("../services/whatsappService");
const qrCodeController = require("../controllers/qrCodeController");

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
