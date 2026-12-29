
const mongoose = require("mongoose");
const Customer = require("../models/Customer");
const Order = require("../models/Order");
const Restaurant = require("../models/Restaurant");

// ==========================================
// HELPERS
// ==========================================

const isValidId = (id) => mongoose.isValidObjectId(id);

const normalizePhone = (phone) =>
  String(phone || "").replace(/\D/g, "");

const getCustomerKey = (phone, name) => {
  const normalizedPhone = normalizePhone(phone);

  if (normalizedPhone) {
    return `phone-${normalizedPhone}`;
  }

  return `name-${String(name || "").trim().toLowerCase()}`;
};

// ==========================================
// GET RESTAURANT ID
// ==========================================

const getRestaurantId = (req) => {
  if (req.customerScope === "superAdmin") {
    return req.query.restaurantId || req.body.restaurantId;
  }

  return req.subAdmin?.restaurantId;
};

// ==========================================
// VALIDATE RESTAURANT
// ==========================================

const validateRestaurant = async (restaurantId) => {
  if (!restaurantId || !isValidId(restaurantId)) {
    return null;
  }

  return Restaurant.findById(restaurantId);
};

// ==========================================
// SYNC CUSTOMERS FROM ORDERS
// ==========================================

const syncRestaurantCustomers = async (restaurantId) => {
  const orders = await Order.find({
    restaurant: restaurantId,
  }).sort({ createdAt: 1 });

  const customerMap = new Map();

  for (const order of orders) {
    if (!order.customerName) continue;

    const customerKey = getCustomerKey(
      order.phone,
      order.customerName
    );

    if (!customerMap.has(customerKey)) {
      customerMap.set(customerKey, {
        restaurant: restaurantId,
        customerKey,
        name: order.customerName,
        phone: order.phone || "",
      });
    }
  }

  const customers = Array.from(customerMap.values());

  for (const customer of customers) {
    await Customer.findOneAndUpdate(
      {
        restaurant: restaurantId,
        customerKey: customer.customerKey,
      },
      {
        $set: {
          name: customer.name,
          phone: customer.phone,
        },
        $setOnInsert: {
          status: "Active",
          email: "",
        },
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      }
    );
  }

  return customers.length;
};

// ==========================================
// GET RESTAURANTS FOR SUPER ADMIN CUSTOMER VIEW
// ==========================================

exports.getCustomerRestaurants = async (req, res) => {
  try {
    const [restaurants, orderCounts] = await Promise.all([
      Restaurant.find(
        {},
        "restaurantName ownerName address.city createdAt"
      )
        .sort({ createdAt: -1 })
        .lean(),

      Order.aggregate([
        {
          $group: {
            _id: "$restaurant",
            orderCount: { $sum: 1 },
          },
        },
      ]),
    ]);

    const orderCountByRestaurant = new Map(
      orderCounts.map((entry) => [
        String(entry._id),
        entry.orderCount,
      ])
    );

    return res.status(200).json({
      success: true,
      restaurants: restaurants.map((restaurant) => ({
        ...restaurant,
        orderCount:
          orderCountByRestaurant.get(String(restaurant._id)) || 0,
      })),
    });
  } catch (error) {
    console.error("Get Customer Restaurants Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch restaurants for customers.",
      error: error.message,
    });
  }
};

// ==========================================
// GET ALL CUSTOMERS
// SUPER ADMIN / SUB ADMIN
// ==========================================

exports.getCustomers = async (req, res) => {
  try {
    const restaurantId = getRestaurantId(req);

    if (!restaurantId || !isValidId(restaurantId)) {
      return res.status(400).json({
        success: false,
        message: "Valid restaurant ID is required.",
      });
    }

    const restaurant = await validateRestaurant(restaurantId);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found.",
      });
    }

    // Generate or synchronize customers from orders.
    await syncRestaurantCustomers(restaurantId);

    const [customers, orders] = await Promise.all([
      Customer.find({
        restaurant: restaurantId,
      }).sort({ updatedAt: -1 }),

      Order.find({
        restaurant: restaurantId,
      }).sort({ createdAt: 1 }),
    ]);

    const orderMap = new Map();

    orders.forEach((order) => {
      const key = getCustomerKey(
        order.phone,
        order.customerName
      );

      if (!orderMap.has(key)) {
        orderMap.set(key, []);
      }

      orderMap.get(key).push(order);
    });

    const result = customers.map((customer) => {
      const customerOrders =
        orderMap.get(customer.customerKey) || [];

      const completedOrders = customerOrders.filter(
        (order) => order.status === "Completed"
      ).length;

      const totalSpent = customerOrders.reduce(
        (total, order) => {
          if (
            order.paymentStatus === "Paid" &&
            order.status !== "Cancelled"
          ) {
            return total + (Number(order.total) || 0);
          }

          return total;
        },
        0
      );

      const dates = customerOrders
        .map((order) => order.createdAt)
        .filter(Boolean)
        .sort((a, b) => new Date(a) - new Date(b));

      return {
        id: String(customer._id),
        name: customer.name,
        phone: customer.phone,
        email: customer.email || "",
        status: customer.status,

        totalOrders: customerOrders.length,
        completedOrders,
        totalSpent,

        firstOrderDate: dates[0] || null,
        lastOrderDate: dates[dates.length - 1] || null,
      };
    });

    return res.status(200).json({
      success: true,
      count: result.length,
      customers: result,
    });
  } catch (error) {
    console.error("Get Customers Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch customers.",
      error: error.message,
    });
  }
};

// ==========================================
// GET CUSTOMER ORDER HISTORY
// ==========================================

exports.getCustomerOrders = async (req, res) => {
  try {
    const restaurantId = getRestaurantId(req);
    const customerId = req.params.id;

    if (
      !restaurantId ||
      !isValidId(restaurantId) ||
      !isValidId(customerId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid restaurant or customer ID.",
      });
    }

    const customer = await Customer.findOne({
      _id: customerId,
      restaurant: restaurantId,
    });

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found.",
      });
    }

    const orders = await Order.find({
      restaurant: restaurantId,
      phone: customer.phone,
    }).sort({ createdAt: -1 });

    const result = orders.map((order) => ({
      id: order.orderId,
      table: order.tableNumber,
      total: order.total,
      paymentStatus: order.paymentStatus,
      status: order.status,
      date: order.createdAt,
    }));

    return res.status(200).json({
      success: true,
      count: result.length,
      orders: result,
    });
  } catch (error) {
    console.error("Customer Order History Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch customer order history.",
      error: error.message,
    });
  }
};

// ==========================================
// UPDATE CUSTOMER STATUS
// ==========================================

exports.updateCustomerStatus = async (req, res) => {
  try {
    const restaurantId = getRestaurantId(req);
    const customerId = req.params.id;
    const { status } = req.body;

    if (
      !restaurantId ||
      !isValidId(restaurantId) ||
      !isValidId(customerId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid restaurant or customer ID.",
      });
    }

    if (!["Active", "Inactive"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be Active or Inactive.",
      });
    }

    const customer = await Customer.findOneAndUpdate(
      {
        _id: customerId,
        restaurant: restaurantId,
      },
      {
        $set: { status },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Customer ${status.toLowerCase()} successfully.`,
      customer: {
        id: String(customer._id),
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        status: customer.status,
      },
    });
  } catch (error) {
    console.error("Update Customer Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update customer status.",
      error: error.message,
    });
  }
};
