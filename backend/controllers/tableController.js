
const mongoose = require("mongoose");

const Table = require("../models/Table");
const QRCode = require("../models/QRCode");
const Restaurant = require("../models/Restaurant");

// =====================================
// GET RESTAURANT ID
// =====================================
const getId = (value) => {
  if (!value) return null;
  return value._id || value.id || value;
};

const getRestaurantId = (req) => {
  // Sub Admin can only manage their assigned restaurant
  if (req.tableScope === "subAdmin") {
    return getId(
      req.subAdmin?.restaurantId || req.subAdmin?.restaurant
    );
  }

  // Super Admin selects a restaurant
  return getId(req.body?.restaurantId || req.query?.restaurantId);
};

// =====================================
// VALIDATE RESTAURANT
// =====================================
const validateRestaurant = async (restaurantId) => {
  if (!restaurantId || !mongoose.isValidObjectId(restaurantId)) {
    return null;
  }

  return Restaurant.findById(restaurantId);
};

// =====================================
// VALIDATE TABLE STATUS
// =====================================
const allowedStatuses = [
  "Available",
  "Occupied",
  "Inactive",
  "Maintenance",
];

const validateStatus = (status) => allowedStatuses.includes(status);

// =====================================
// CREATE TABLE
// =====================================
exports.createTable = async (req, res) => {
  try {
    const {
      tableName,
      tableNumber,
      capacity,
      type,
      description,
      section,
      status,
    } = req.body;

    const restaurantId = getRestaurantId(req);

    if (!restaurantId || !mongoose.isValidObjectId(restaurantId)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid restaurant.",
      });
    }

    // Support both frontend field names
    const finalTableNumber = String(
      tableNumber || tableName || ""
    ).trim().toUpperCase();

    if (!finalTableNumber) {
      return res.status(400).json({
        success: false,
        message: "Table number or table name is required.",
      });
    }

    const parsedCapacity = Number(capacity);

    if (!Number.isInteger(parsedCapacity) || parsedCapacity < 1) {
      return res.status(400).json({
        success: false,
        message: "Capacity must be a positive whole number.",
      });
    }

    const finalStatus = status || "Available";

    if (!validateStatus(finalStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid table status.",
      });
    }

    const restaurant = await validateRestaurant(restaurantId);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found.",
      });
    }

    // Check duplicate table number in this restaurant
    const existingTable = await Table.findOne({
      restaurant: restaurantId,
      tableNumber: finalTableNumber,
    });

    if (existingTable) {
      return res.status(409).json({
        success: false,
        message: "This table number already exists in this restaurant.",
      });
    }

    const table = await Table.create({
      tableNumber: finalTableNumber,
      tableName: String(tableName || finalTableNumber).trim(),
      capacity: parsedCapacity,
      type: String(type || "Indoor").trim(),
      description: String(description || "").trim(),
      section: String(section || type || "Main Hall").trim(),
      status: finalStatus,
      restaurant: restaurantId,
      ...(req.tableScope === "subAdmin" && req.subAdmin?._id
        ? { createdBy: req.subAdmin._id }
        : {}),
      ...(req.tableScope === "superAdmin" &&
      (req.admin?._id || req.admin?.id)
        ? { createdBy: req.admin._id || req.admin.id }
        : {}),
    });

    return res.status(201).json({
      success: true,
      message: "Table created successfully.",
      table,
    });
  } catch (error) {
    console.error("Create Table Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This table number already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to create table.",
    });
  }
};

// =====================================
// GET ALL TABLES
// =====================================
exports.getAllTables = async (req, res) => {
  try {
    const restaurantId = getRestaurantId(req);

    if (!restaurantId || !mongoose.isValidObjectId(restaurantId)) {
      return res.status(400).json({
        success: false,
        message:
          req.tableScope === "superAdmin"
            ? "Please select a restaurant."
            : "No valid restaurant is assigned to this Sub Admin.",
      });
    }

    const restaurant = await validateRestaurant(restaurantId);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found.",
      });
    }

    const tables = await Table.find({
      restaurant: restaurantId,
    })
      .populate("restaurant", "name restaurantName")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: tables.length,
      tables,
    });
  } catch (error) {
    console.error("Get Tables Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to fetch tables.",
    });
  }
};

// =====================================
// GET TABLE BY ID
// =====================================
exports.getTableById = async (req, res) => {
  try {
    const restaurantId = getRestaurantId(req);

    if (!restaurantId || !mongoose.isValidObjectId(restaurantId)) {
      return res.status(400).json({
        success: false,
        message: "Valid restaurant ID is required.",
      });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid table ID.",
      });
    }

    const table = await Table.findOne({
      _id: req.params.id,
      restaurant: restaurantId,
    }).populate("restaurant", "name restaurantName");

    if (!table) {
      return res.status(404).json({
        success: false,
        message: "Table not found.",
      });
    }

    return res.status(200).json({
      success: true,
      table,
    });
  } catch (error) {
    console.error("Get Table Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to fetch table.",
    });
  }
};

// =====================================
// UPDATE TABLE
// =====================================
exports.updateTable = async (req, res) => {
  try {
    const restaurantId = getRestaurantId(req);

    if (!restaurantId || !mongoose.isValidObjectId(restaurantId)) {
      return res.status(400).json({
        success: false,
        message: "Valid restaurant ID is required.",
      });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid table ID.",
      });
    }

    const table = await Table.findOne({
      _id: req.params.id,
      restaurant: restaurantId,
    });

    if (!table) {
      return res.status(404).json({
        success: false,
        message: "Table not found.",
      });
    }

    const {
      tableNumber,
      tableName,
      capacity,
      type,
      description,
      section,
      status,
    } = req.body;

    // Accept tableName as an alias for tableNumber
    const requestedNumber = tableNumber ?? tableName;

    if (requestedNumber !== undefined) {
      const normalizedNumber = String(requestedNumber)
        .trim()
        .toUpperCase();

      if (!normalizedNumber) {
        return res.status(400).json({
          success: false,
          message: "Table number cannot be empty.",
        });
      }

      const duplicate = await Table.findOne({
        restaurant: restaurantId,
        tableNumber: normalizedNumber,
        _id: { $ne: table._id },
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "This table number already exists.",
        });
      }

      table.tableNumber = normalizedNumber;
    }

    if (tableName !== undefined) {
      table.tableName = String(tableName).trim();
    }

    if (capacity !== undefined) {
      const parsedCapacity = Number(capacity);

      if (!Number.isInteger(parsedCapacity) || parsedCapacity < 1) {
        return res.status(400).json({
          success: false,
          message: "Capacity must be a positive whole number.",
        });
      }

      table.capacity = parsedCapacity;
    }

    if (type !== undefined) {
      table.type = String(type).trim();

      if (section === undefined) {
        table.section = table.type || "Main Hall";
      }
    }

    if (description !== undefined) {
      table.description = String(description).trim();
    }

    if (section !== undefined) {
      table.section = String(section).trim();
    }

    if (status !== undefined) {
      if (!validateStatus(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid table status.",
        });
      }

      table.status = status;
    }

    await table.save();

    return res.status(200).json({
      success: true,
      message: "Table updated successfully.",
      table,
    });
  } catch (error) {
    console.error("Update Table Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This table number already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to update table.",
    });
  }
};

// =====================================
// UPDATE TABLE STATUS
// =====================================
exports.updateTableStatus = async (req, res) => {
  try {
    const restaurantId = getRestaurantId(req);
    const { status } = req.body;

    if (!restaurantId || !mongoose.isValidObjectId(restaurantId)) {
      return res.status(400).json({
        success: false,
        message: "Valid restaurant ID is required.",
      });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid table ID.",
      });
    }

    if (!validateStatus(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid table status.",
      });
    }

    const table = await Table.findOneAndUpdate(
      {
        _id: req.params.id,
        restaurant: restaurantId,
      },
      { $set: { status } },
      { new: true, runValidators: true }
    );

    if (!table) {
      return res.status(404).json({
        success: false,
        message: "Table not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Table status updated successfully.",
      table,
    });
  } catch (error) {
    console.error("Update Table Status Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to update table status.",
    });
  }
};

// =====================================
// DELETE TABLE
// =====================================
exports.deleteTable = async (req, res) => {
  try {
    const restaurantId = getRestaurantId(req);

    if (!restaurantId || !mongoose.isValidObjectId(restaurantId)) {
      return res.status(400).json({
        success: false,
        message: "Valid restaurant ID is required.",
      });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid table ID.",
      });
    }

    const table = await Table.findOne({
      _id: req.params.id,
      restaurant: restaurantId,
    });

    if (!table) {
      return res.status(404).json({
        success: false,
        message: "Table not found.",
      });
    }

    // Remove QR code records associated with this table
    await QRCode.deleteMany({
      table: table._id,
      restaurant: restaurantId,
    });

    await table.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Table deleted successfully.",
    });
  } catch (error) {
    console.error("Delete Table Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to delete table.",
    });
  }
};
