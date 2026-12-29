
const SuperAdmin = require("../models/SuperAdmin");
const Order = require("../models/Order");
const Menu = require("../models/Menu");

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// ==================================
// CREATE SUPER ADMIN
// ==================================
const createSuperAdmin = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingAdmin = await SuperAdmin.findOne({
      email: normalizedEmail,
    });

    if (existingAdmin) {
      return res.status(409).json({
        success: false,
        message: "Super Admin already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const admin = await SuperAdmin.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
    });

    return res.status(201).json({
      success: true,
      message: "Super Admin created successfully",
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    console.error("Super Admin Registration Error:", error);

    return res.status(500).json({
      success: false,
      message: "Super Admin registration failed",
    });
  }
};

// ==================================
// SUPER ADMIN LOGIN
// ==================================
const loginSuperAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const admin = await SuperAdmin.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password");

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (!admin.isActive) {
      return res.status(403).json({
        success: false,
        message: "Super Admin account is inactive",
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      admin.password
    );

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing from .env");
    }

    const token = jwt.sign(
      {
        id: admin._id,
        role: admin.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d",
      }
    );

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    console.error("Super Admin Login Error:", error);

    return res.status(500).json({
      success: false,
      message: "Super Admin login failed",
    });
  }
};

// ==================================
// SUPER ADMIN DASHBOARD
// ==================================
const getSuperAdminDashboard = async (req, res) => {
  try {
    // Check MongoDB connection
    if (Order.db.readyState !== 1) {
      throw new Error("MongoDB is not connected");
    }

    const range = req.query.range || "week";
    const rangeFormats = {
      today: "%H:00",
      week: "%Y-%m-%d",
      month: "%Y-%m-%d",
      year: "%Y-%m",
    };

    if (
      typeof range !== "string" ||
      !Object.prototype.hasOwnProperty.call(rangeFormats, range)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid dashboard date range",
      });
    }

    const now = new Date();

    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);

    const tomorrowStart = new Date(todayStart);
    tomorrowStart.setDate(tomorrowStart.getDate() + 1);

    const rangeStart = new Date(todayStart);

    if (range === "week") {
      rangeStart.setDate(rangeStart.getDate() - 6);
    } else if (range === "month") {
      rangeStart.setDate(rangeStart.getDate() - 29);
    } else if (range === "year") {
      rangeStart.setMonth(0, 1);
    }

    // ==================================
    // FETCH DASHBOARD DATA
    // ==================================

    const [
      totalOrders,
      paidOrders,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      totalRevenueResult,
      todayRevenueResult,
      todayOrders,
      paidOrdersToday,
      averageResult,
      revenueByDay,
      topItems,
      recentOrders,
    ] = await Promise.all([
      Order.countDocuments(),

      Order.countDocuments({
        paymentStatus: "Paid",
      }),

      Order.countDocuments({
        status: "Pending",
      }),

      Order.countDocuments({
        status: "Completed",
      }),

      Order.countDocuments({
        status: "Cancelled",
      }),

      // Total paid revenue
      Order.aggregate([
        {
          $match: {
            paymentStatus: "Paid",
          },
        },
        {
          $group: {
            _id: null,
            total: {
              $sum: "$total",
            },
          },
        },
      ]),

      // Today's paid sales
      Order.aggregate([
        {
          $match: {
            paymentStatus: "Paid",
            createdAt: {
              $gte: todayStart,
              $lt: tomorrowStart,
            },
          },
        },
        {
          $group: {
            _id: null,
            total: {
              $sum: "$total",
            },
          },
        },
      ]),

      // Today's orders
      Order.countDocuments({
        createdAt: {
          $gte: todayStart,
          $lt: tomorrowStart,
        },
      }),

      Order.countDocuments({
        paymentStatus: "Paid",
        createdAt: {
          $gte: todayStart,
          $lt: tomorrowStart,
        },
      }),

      // Average paid order value
      Order.aggregate([
        {
          $match: {
            paymentStatus: "Paid",
          },
        },
        {
          $group: {
            _id: null,
            average: {
              $avg: "$total",
            },
          },
        },
      ]),

      // Revenue for the selected date range
      Order.aggregate([
        {
          $match: {
            paymentStatus: "Paid",
            createdAt: {
              $gte: rangeStart,
              $lt: tomorrowStart,
            },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: rangeFormats[range],
                date: "$createdAt",
              },
            },
            revenue: {
              $sum: "$total",
            },
          },
        },
        {
          $sort: {
            _id: 1,
          },
        },
      ]),

      // Paid revenue by item
      Order.aggregate([
        {
          $match: {
            paymentStatus: "Paid",
          },
        },
        {
          $unwind: "$items",
        },
        {
          $match: {
            "items.name": { $type: "string", $ne: "" },
          },
        },
        {
          $group: {
            _id: {
              $ifNull: [
                { $toString: "$items.menuItem" },
                { $concat: ["legacy:", "$items.name"] },
              ],
            },
            name: {
              $first: "$items.name",
            },
            menuItem: {
              $first: "$items.menuItem",
            },
            revenue: {
              $sum: {
                $multiply: [
                  { $ifNull: ["$items.price", 0] },
                  { $ifNull: ["$items.quantity", 0] },
                ],
              },
            },
            quantitySold: {
              $sum: { $ifNull: ["$items.quantity", 0] },
            },
          },
        },
        {
          $sort: {
            revenue: -1,
          },
        },
        {
          $limit: 5,
        },
      ]),

      // Recent orders
      Order.find()
        .sort({ createdAt: -1 })
        .limit(10)
        .select(
          "orderId customerName tableNumber items total paymentStatus status createdAt"
        )
        .lean(),
    ]);

    const topItemMenuIds = topItems
      .map((item) => item.menuItem)
      .filter(Boolean);
    const topItemMenus = topItemMenuIds.length
      ? await Menu.find({ _id: { $in: topItemMenuIds } })
        .select("_id image")
        .lean()
      : [];
    const topItemImages = new Map(
      topItemMenus.map((menu) => [String(menu._id), menu.image])
    );
    const catalogFallbackItems = topItems.length
      ? []
      : await Menu.find({ isAvailable: { $ne: false } })
        .select("name image")
        .sort({ name: 1 })
        .limit(4)
        .lean();

    // ==================================
    // DASHBOARD METRICS
    // ==================================

    const metrics = {
      totalRevenue: totalRevenueResult[0]?.total || 0,
      todaySales: todayRevenueResult[0]?.total || 0,
      totalOrders,
      paidOrders,
      todayOrders,
      paidOrdersToday,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      averageOrderValue: Math.round(
        averageResult[0]?.average || 0
      ),
    };

    // ==================================
    // REVENUE CHART
    // ==================================

    const revenueChart = revenueByDay.map((item) => ({
      label: item._id,
      revenue: item.revenue,
    }));

    // ==================================
    // RECENT ORDERS
    // ==================================

    const formattedOrders = recentOrders.map((order) => ({
      id: order.orderId || String(order._id),
      customer: order.customerName || "Unknown Customer",
      table: order.tableNumber || "N/A",
      items: `${Array.isArray(order.items) ? order.items.length : 0} items`,
      amount: order.total || 0,
      payment: order.paymentStatus || "Pending",
      status: order.status || "Pending",
      date: order.createdAt,
    }));

    // ==================================
    // SUCCESS RESPONSE
    // ==================================

    return res.status(200).json({
      success: true,
      message: "Dashboard data fetched successfully",
      metrics,
      revenueChart,
      topItems: topItems.length
        ? topItems.map((item) => ({
          name: item.name || item._id,
          revenue: item.revenue,
          quantitySold: item.quantitySold,
          image: topItemImages.get(String(item.menuItem)) || "",
          isCatalogFallback: false,
        }))
        : catalogFallbackItems.map((item) => ({
          name: item.name,
          revenue: 0,
          quantitySold: 0,
          image: item.image || "",
          isCatalogFallback: true,
        })),
      recentOrders: formattedOrders,
    });

  } catch (error) {
    // ==================================
    // DETAILED ERROR LOGGING
    // ==================================

    console.error("========== DASHBOARD ERROR ==========");
    console.error("Error Name:", error.name);
    console.error("Error Message:", error.message);
    console.error("Error Stack:", error.stack);
    console.error("======================================");

    return res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard data",
      error: error.message,
    });
  }
};

// ==================================
// EXPORT ALL CONTROLLERS
// ==================================

module.exports = {
  createSuperAdmin,
  loginSuperAdmin,
  getSuperAdminDashboard,
};
