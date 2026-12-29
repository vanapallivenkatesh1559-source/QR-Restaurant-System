const assert = require("node:assert/strict");
const test = require("node:test");

const Menu = require("../models/Menu");
const menuController = require("../controllers/menuController");

test("creates a menu item without a category", async () => {
  const originalCreate = Menu.create;
  Menu.create = async (menu) => menu;

  const response = {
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

  try {
    await menuController.createMenu(
      {
        subAdmin: {
          restaurantId: "507f1f77bcf86cd799439011",
          id: "507f1f77bcf86cd799439012",
        },
        body: {
          name: "Test dish",
          price: 100,
        },
      },
      response
    );

    assert.equal(response.statusCode, 201);
    assert.equal(response.body.menu.category, "");
  } finally {
    Menu.create = originalCreate;
  }
});
