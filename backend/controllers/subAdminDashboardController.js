
const mongoose = require("mongoose");
const Order = require("../models/Order");
const Menu = require("../models/Menu");

const getDashboardSummary = async (req, res) => {
  try {
    const restaurantId = req.subAdmin?.restaurantId;

    if (!mongoose.isValidObjectId(restaurantId)) {
      return res.status(401).json({
        success: false,
        message: "Valid restaurant assignment required",
      });
    }

    const restaurantFilter = {
      restaurant: new mongoose.Types.ObjectId(restaurantId),
    };

    // Fetch order and menu statistics together
    const [
      totalOrders,
      pendingOrders,
      preparingOrders,
      readyOrders,
      completedOrders,
      cancelledOrders,
      totalMenuItems,
      availableMenuItems,
      unavailableMenuItems,
      recentOrders,
    ] = await Promise.all([
      Order.countDocuments(restaurantFilter),

      Order.countDocuments({
        ...restaurantFilter,
        status: "Pending",
      }),

      Order.countDocuments({
        ...restaurantFilter,
        status: "Preparing",
      }),

      Order.countDocuments({
        ...restaurantFilter,
        status: "Ready",
      }),

      Order.countDocuments({
        ...restaurantFilter,
        status: "Completed",
      }),

      Order.countDocuments({
        ...restaurantFilter,
        status: "Cancelled",
      }),

      Menu.countDocuments(restaurantFilter),

      Menu.countDocuments({
        ...restaurantFilter,
        isAvailable: true,
      }),

      Menu.countDocuments({
        ...restaurantFilter,
        isAvailable: false,
      }),

      Order.find(restaurantFilter)
        .sort({ createdAt: -1 })
        .limit(5)
        .select(
          "orderId customerName phone tableNumber items total status paymentMethod paymentStatus createdAt"
        ),
    ]);

    return res.status(200).json({
      success: true,
      message: "Dashboard summary fetched successfully",

      summary: {
        orders: {
          total: totalOrders,
          pending: pendingOrders,
          preparing: preparingOrders,
          ready: readyOrders,
          completed: completedOrders,
          cancelled: cancelledOrders,
        },

        menu: {
          total: totalMenuItems,
          available: availableMenuItems,
          unavailable: unavailableMenuItems,
        },
      },

      recentOrders,
    });
  } catch (error) {
    console.error("Sub Admin Dashboard Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch dashboard summary",
    });
  }
};

module.exports = {
  getDashboardSummary,
};
