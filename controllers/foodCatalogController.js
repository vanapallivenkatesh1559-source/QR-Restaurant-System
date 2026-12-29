const mongoose = require("mongoose");

const Restaurant = require("../models/Restaurant");
const FoodCategory = require("../models/FoodCategory");
const Extra = require("../models/Extra");

const resources = {
  categories: {
    Model: FoodCategory,
    responseKey: "categories",
    itemKey: "category",
  },
  extras: {
    Model: Extra,
    responseKey: "extras",
    itemKey: "extra",
  },
};

const getResource = (req, res) => {
  const resource = resources[req.params.resource];

  if (!resource) {
    res.status(404).json({
      success: false,
      message: "Food catalog resource not found.",
    });
    return null;
  }

  return resource;
};

const getActor = (req) =>
  req.admin
    ? { id: req.admin.id, role: "super_admin" }
    : {
        id: req.subAdmin?.id,
        role: "sub_admin",
      };

const getRestaurantId = (req, actor, isCreate = false) =>
  actor.role === "sub_admin"
    ? req.subAdmin?.restaurantId
    : isCreate
      ? req.body.restaurantId || req.body.restaurant
      : req.query.restaurantId;

const validateRestaurantId = (restaurantId, res) => {
  if (!mongoose.isValidObjectId(restaurantId)) {
    res.status(400).json({
      success: false,
      message: "Please select a valid restaurant.",
    });
    return false;
  }

  return true;
};

const buildUpdates = (resourceName, body, isCreate = false) => {
  const updates = {};

  if (isCreate || body.name !== undefined) {
    if (typeof body.name !== "string" || !body.name.trim()) {
      throw new Error("Name is required.");
    }
    updates.name = body.name.trim();
  }

  if (body.description !== undefined) {
    if (typeof body.description !== "string") {
      throw new Error("Invalid description.");
    }
    updates.description = body.description.trim();
  } else if (isCreate) {
    updates.description = "";
  }

  if (body.status !== undefined) {
    if (!["Active", "Inactive"].includes(body.status)) {
      throw new Error("Invalid status.");
    }
    updates.status = body.status;
  } else if (isCreate) {
    updates.status = "Active";
  }

  if (resourceName === "categories") {
    if (body.image !== undefined) {
      if (typeof body.image !== "string") {
        throw new Error("Invalid image.");
      }
      updates.image = body.image.trim();
    } else if (isCreate) {
      updates.image = "";
    }

    if (body.displayOrder !== undefined || isCreate) {
      const displayOrder =
        body.displayOrder === undefined || body.displayOrder === ""
          ? 1
          : Number(body.displayOrder);

      if (!Number.isFinite(displayOrder) || displayOrder < 0) {
        throw new Error("Please enter a valid display order.");
      }
      updates.displayOrder = displayOrder;
    }
  } else if (body.price !== undefined || isCreate) {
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

  return updates;
};

const sendValidationError = (res, error) =>
  res.status(400).json({
    success: false,
    message: error.message,
  });

const getAll = async (req, res) => {
  const resource = getResource(req, res);
  if (!resource) return;

  const actor = getActor(req);
  const restaurantId = getRestaurantId(req, actor);

  if (!validateRestaurantId(restaurantId, res)) return;

  try {
    const items = await resource.Model.find({
      restaurant: restaurantId,
    }).sort(
      req.params.resource === "categories"
        ? { displayOrder: 1, createdAt: -1 }
        : { createdAt: -1 }
    );

    return res.status(200).json({
      success: true,
      count: items.length,
      [resource.responseKey]: items,
    });
  } catch (error) {
    console.error("Get Food Catalog Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch food catalog items.",
    });
  }
};

const create = async (req, res) => {
  const resource = getResource(req, res);
  if (!resource) return;

  const actor = getActor(req);
  const restaurantId = getRestaurantId(req, actor, true);

  if (!validateRestaurantId(restaurantId, res)) return;

  try {
    if (!(await Restaurant.exists({ _id: restaurantId }))) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found.",
      });
    }

    const item = await resource.Model.create({
      ...buildUpdates(req.params.resource, req.body, true),
      restaurant: restaurantId,
      createdBy: actor.id,
      createdByRole: actor.role,
    });

    return res.status(201).json({
      success: true,
      message: "Food catalog item created successfully.",
      [resource.itemKey]: item,
    });
  } catch (error) {
    if (
      error.message.includes("required") ||
      error.message.includes("valid") ||
      error.message.includes("Invalid")
    ) {
      return sendValidationError(res, error);
    }

    console.error("Create Food Catalog Item Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to create food catalog item.",
    });
  }
};

const update = async (req, res) => {
  const resource = getResource(req, res);
  if (!resource) return;

  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid item ID.",
    });
  }

  const actor = getActor(req);
  const restaurantId = getRestaurantId(req, actor);

  if (!validateRestaurantId(restaurantId, res)) return;

  try {
    const updates = buildUpdates(req.params.resource, req.body);
    if (!Object.keys(updates).length) {
      return res.status(400).json({
        success: false,
        message: "No update fields provided.",
      });
    }

    const item = await resource.Model.findOneAndUpdate(
      {
        _id: req.params.id,
        restaurant: restaurantId,
      },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Food catalog item not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Food catalog item updated successfully.",
      [resource.itemKey]: item,
    });
  } catch (error) {
    if (
      error.message.includes("required") ||
      error.message.includes("valid") ||
      error.message.includes("Invalid")
    ) {
      return sendValidationError(res, error);
    }

    console.error("Update Food Catalog Item Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update food catalog item.",
    });
  }
};

const remove = async (req, res) => {
  const resource = getResource(req, res);
  if (!resource) return;

  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid item ID.",
    });
  }

  const actor = getActor(req);
  const restaurantId = getRestaurantId(req, actor);

  if (!validateRestaurantId(restaurantId, res)) return;

  try {
    const item = await resource.Model.findOneAndDelete({
      _id: req.params.id,
      restaurant: restaurantId,
    });

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Food catalog item not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Food catalog item deleted successfully.",
    });
  } catch (error) {
    console.error("Delete Food Catalog Item Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to delete food catalog item.",
    });
  }
};

module.exports = { getAll, create, update, remove };
