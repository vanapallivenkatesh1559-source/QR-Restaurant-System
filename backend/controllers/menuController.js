
const mongoose = require("mongoose");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const Menu = require("../models/Menu");
const Restaurant = require("../models/Restaurant");

const MENU_IMAGE_DIRECTORY = path.join(
  __dirname,
  "..",
  "uploads",
  "menu-items"
);
const MAX_MENU_IMAGE_SIZE = 5 * 1024 * 1024;
const MENU_IMAGE_TYPES = {
  "image/jpeg": {
    extension: ".jpg",
    matches: (buffer) =>
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff,
  },
  "image/png": {
    extension: ".png",
    matches: (buffer) =>
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
      ),
  },
  "image/webp": {
    extension: ".webp",
    matches: (buffer) =>
      buffer.length >= 12 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP",
  },
  "image/gif": {
    extension: ".gif",
    matches: (buffer) =>
      buffer.length >= 6 &&
      ["GIF87a", "GIF89a"].includes(buffer.toString("ascii", 0, 6)),
  },
};

const isValidId = (id) => mongoose.isValidObjectId(id);

const getSubAdminRestaurantId = (req) => {
  const id = req.subAdmin?.restaurantId;
  return isValidId(id) ? id : null;
};

const validateMenuData = (body, isCreate = false) => {
  const updates = {};

  if (isCreate || body.name !== undefined) {
    if (typeof body.name !== "string" || !body.name.trim()) {
      throw new Error("Menu name is required.");
    }
    updates.name = body.name.trim();
  }

  if (body.category !== undefined) {
    if (typeof body.category !== "string") {
      throw new Error("Invalid category.");
    }
    updates.category = body.category.trim();
  } else if (isCreate) {
    updates.category = "";
  }

  if (body.description !== undefined) {
    if (typeof body.description !== "string") {
      throw new Error("Invalid description.");
    }
    updates.description = body.description.trim();
  } else if (isCreate) {
    updates.description = "";
  }

  if (isCreate || body.price !== undefined) {
    const price = Number(body.price);

    if (
      body.price === "" ||
      body.price === null ||
      body.price === undefined ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      throw new Error("Please enter a valid price.");
    }

    updates.price = price;
  }

  if (body.image !== undefined) {
    if (typeof body.image !== "string") {
      throw new Error("Invalid image.");
    }
    updates.image = body.image.trim();
  } else if (isCreate) {
    updates.image = "";
  }

  if (body.isAvailable !== undefined) {
    if (typeof body.isAvailable === "boolean") {
      updates.isAvailable = body.isAvailable;
    } else if (
      body.isAvailable === "true" ||
      body.isAvailable === "false"
    ) {
      updates.isAvailable = body.isAvailable === "true";
    } else {
      throw new Error("Invalid availability value.");
    }
  } else if (isCreate) {
    updates.isAvailable = true;
  }

  return updates;
};

const sendError = (res, error, fallback) => {
  const validationErrors = [
    "required",
    "valid",
    "Invalid",
    "cannot",
    "Category",
    "Menu name",
    "description",
    "availability",
    "price",
  ];

  if (validationErrors.some((word) => error.message.includes(word))) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  console.error(fallback, error);

  return res.status(500).json({
    success: false,
    message: fallback,
  });
};

// ======================================
// SUB ADMIN: GET ALL MENUS
// ======================================
const getAllMenus = async (req, res) => {
  try {
    const restaurantId = getSubAdminRestaurantId(req);

    if (!restaurantId) {
      return res.status(401).json({
        success: false,
        message: "Valid restaurant assignment required.",
      });
    }

    const menus = await Menu.find({
      restaurant: restaurantId,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: menus.length,
      menus,
    });
  } catch (error) {
    return sendError(res, error, "Unable to fetch menu items.");
  }
};

// ======================================
// SUPER ADMIN: GET ALL MENUS
// ======================================
const getAllMenusSuperAdmin = async (req, res) => {
  try {
    const filter = {};

    if (req.query.restaurantId) {
      if (!isValidId(req.query.restaurantId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid restaurant ID.",
        });
      }

      filter.restaurant = req.query.restaurantId;
    }

    const menus = await Menu.find(filter)
      .populate("restaurant", "restaurantName")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: menus.length,
      menus,
    });
  } catch (error) {
    return sendError(res, error, "Unable to fetch menu items.");
  }
};

// ======================================
// SUB ADMIN: CREATE MENU
// ======================================
const createMenu = async (req, res) => {
  try {
    const restaurantId = getSubAdminRestaurantId(req);

    if (!restaurantId) {
      return res.status(401).json({
        success: false,
        message: "Valid restaurant assignment required.",
      });
    }

    const data = validateMenuData(req.body, true);

    const menu = await Menu.create({
      ...data,
      restaurant: restaurantId,
      createdBy: req.subAdmin.id,
      createdByRole: "sub_admin",
    });

    return res.status(201).json({
      success: true,
      message: "Menu item created successfully.",
      menu,
    });
  } catch (error) {
    return sendError(res, error, "Unable to create menu item.");
  }
};

// ======================================
// SUPER ADMIN: CREATE MENU
// ======================================
const createMenuSuperAdmin = async (req, res) => {
  try {
    const restaurantId =
      req.body.restaurantId || req.body.restaurant;

    if (!isValidId(restaurantId)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid restaurant.",
      });
    }

    const restaurantExists = await Restaurant.exists({
      _id: restaurantId,
    });

    if (!restaurantExists) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found.",
      });
    }

    const data = validateMenuData(req.body, true);

    const menu = await Menu.create({
      ...data,
      restaurant: restaurantId,
      createdBy: req.admin.id,
      createdByRole: "super_admin",
    });

    return res.status(201).json({
      success: true,
      message: "Menu item created successfully.",
      menu,
    });
  } catch (error) {
    return sendError(res, error, "Unable to create menu item.");
  }
};

// ======================================
// SUB ADMIN: GET ONE MENU
// ======================================
const getMenuById = async (req, res) => {
  try {
    const restaurantId = getSubAdminRestaurantId(req);
    const { id } = req.params;

    if (!restaurantId) {
      return res.status(401).json({
        success: false,
        message: "Valid restaurant assignment required.",
      });
    }

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid menu ID.",
      });
    }

    const menu = await Menu.findOne({
      _id: id,
      restaurant: restaurantId,
    });

    if (!menu) {
      return res.status(404).json({
        success: false,
        message: "Menu item not found.",
      });
    }

    return res.json({ success: true, menu });
  } catch (error) {
    return sendError(res, error, "Unable to fetch menu item.");
  }
};

// ======================================
// SUPER ADMIN: GET ONE MENU
// ======================================
const getMenuByIdSuperAdmin = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid menu ID.",
      });
    }

    const menu = await Menu.findById(id).populate(
      "restaurant",
      "restaurantName"
    );

    if (!menu) {
      return res.status(404).json({
        success: false,
        message: "Menu item not found.",
      });
    }

    return res.json({ success: true, menu });
  } catch (error) {
    return sendError(res, error, "Unable to fetch menu item.");
  }
};

// ======================================
// UPDATE HELPER
// ======================================
const updateMenuRecord = async (req, res, filter) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid menu ID.",
      });
    }

    const updates = validateMenuData(req.body);

    if (!Object.keys(updates).length) {
      return res.status(400).json({
        success: false,
        message: "No update fields provided.",
      });
    }

    const menu = await Menu.findOneAndUpdate(
      { _id: id, ...filter },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!menu) {
      return res.status(404).json({
        success: false,
        message: "Menu item not found.",
      });
    }

    return res.json({
      success: true,
      message: "Menu item updated successfully.",
      menu,
    });
  } catch (error) {
    return sendError(res, error, "Unable to update menu item.");
  }
};

const updateMenu = async (req, res) => {
  const restaurantId = getSubAdminRestaurantId(req);

  if (!restaurantId) {
    return res.status(401).json({
      success: false,
      message: "Valid restaurant assignment required.",
    });
  }

  return updateMenuRecord(req, res, {
    restaurant: restaurantId,
  });
};

const updateMenuSuperAdmin = async (req, res) => {
  return updateMenuRecord(req, res, {});
};

// ======================================
// DELETE HELPER
// ======================================
const deleteMenuRecord = async (req, res, filter) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid menu ID.",
      });
    }

    const menu = await Menu.findOneAndDelete({
      _id: id,
      ...filter,
    });

    if (!menu) {
      return res.status(404).json({
        success: false,
        message: "Menu item not found.",
      });
    }

    return res.json({
      success: true,
      message: "Menu item deleted successfully.",
    });
  } catch (error) {
    return sendError(res, error, "Unable to delete menu item.");
  }
};

const deleteMenu = async (req, res) => {
  const restaurantId = getSubAdminRestaurantId(req);

  if (!restaurantId) {
    return res.status(401).json({
      success: false,
      message: "Valid restaurant assignment required.",
    });
  }

  return deleteMenuRecord(req, res, {
    restaurant: restaurantId,
  });
};

const deleteMenuSuperAdmin = async (req, res) => {
  return deleteMenuRecord(req, res, {});
};

const uploadMenuImage = async (req, res) => {
  const { imageData } = req.body || {};
  const match =
    typeof imageData === "string" &&
    /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/]+={0,2})$/.exec(
      imageData
    );

  if (!match) {
    return res.status(400).json({
      success: false,
      message: "Choose a valid JPG, PNG, WEBP, or GIF image.",
    });
  }

  const [, mimeType, encodedImage] = match;
  const imageBuffer = Buffer.from(encodedImage, "base64");
  const imageType = MENU_IMAGE_TYPES[mimeType];

  if (
    imageBuffer.length === 0 ||
    imageBuffer.length > MAX_MENU_IMAGE_SIZE ||
    !imageType.matches(imageBuffer)
  ) {
    return res.status(400).json({
      success: false,
      message: "Image must be valid and no larger than 5 MB.",
    });
  }

  const filename = `${crypto.randomBytes(16).toString("hex")}${imageType.extension}`;
  const filePath = path.join(MENU_IMAGE_DIRECTORY, filename);

  try {
    await fs.promises.mkdir(MENU_IMAGE_DIRECTORY, { recursive: true });
    await fs.promises.writeFile(filePath, imageBuffer, { flag: "wx" });

    return res.status(201).json({
      success: true,
      image: `/uploads/menu-items/${filename}`,
    });
  } catch (error) {
    console.error("Menu image upload error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to upload menu image.",
    });
  }
};

module.exports = {
  createMenu,
  getAllMenus,
  getMenuById,
  updateMenu,
  deleteMenu,

  createMenuSuperAdmin,
  getAllMenusSuperAdmin,
  getMenuByIdSuperAdmin,
  updateMenuSuperAdmin,
  deleteMenuSuperAdmin,
  uploadMenuImage,
};
