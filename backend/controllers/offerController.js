
const mongoose = require("mongoose");
const Offer = require("../models/Offer");
const Restaurant = require("../models/Restaurant");

// ==================================
// CONSTANTS & HELPERS
// ==================================

const validStatuses = ["active", "inactive"];

const isValidId = (id) =>
  mongoose.Types.ObjectId.isValid(id);

const normalizeCode = (code) =>
  String(code || "").trim().toUpperCase();

const validateOffer = (body = {}) => {
  const {
    title,
    code,
    discountType,
    discountValue,
    startDate,
    expiryDate,
    minimumOrderAmount = 0,
    maximumDiscount = null,
    usageLimit = null,
    status,
  } = body;

  if (!title || !code || !discountType || !startDate || !expiryDate) {
    return "Please provide all required offer details.";
  }

  if (!["percentage", "fixed"].includes(discountType)) {
    return "Invalid discount type.";
  }

  if (status !== undefined && !validStatuses.includes(status)) {
    return "Invalid offer status.";
  }

  const value = Number(discountValue);

  if (!Number.isFinite(value) || value <= 0) {
    return "Discount value must be greater than zero.";
  }

  if (discountType === "percentage" && value > 100) {
    return "Percentage discount cannot exceed 100.";
  }

  if (
    minimumOrderAmount !== null &&
    (!Number.isFinite(Number(minimumOrderAmount)) ||
      Number(minimumOrderAmount) < 0)
  ) {
    return "Invalid minimum order amount.";
  }

  if (
    maximumDiscount !== null &&
    maximumDiscount !== "" &&
    (!Number.isFinite(Number(maximumDiscount)) ||
      Number(maximumDiscount) < 0)
  ) {
    return "Invalid maximum discount.";
  }

  if (
    usageLimit !== null &&
    usageLimit !== "" &&
    (!Number.isInteger(Number(usageLimit)) ||
      Number(usageLimit) < 1)
  ) {
    return "Usage limit must be a positive whole number.";
  }

  const start = new Date(startDate);
  const expiry = new Date(expiryDate);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(expiry.getTime()) ||
    expiry <= start
  ) {
    return "Expiry date must be later than the start date.";
  }

  return null;
};

const buildOfferData = (body) => ({
  title: String(body.title).trim(),
  code: normalizeCode(body.code),
  description: String(body.description || "").trim(),
  discountType: body.discountType,
  discountValue: Number(body.discountValue),
  minimumOrderAmount: Number(body.minimumOrderAmount || 0),

  maximumDiscount:
    body.maximumDiscount === "" ||
    body.maximumDiscount === null ||
    body.maximumDiscount === undefined
      ? null
      : Number(body.maximumDiscount),

  startDate: new Date(body.startDate),
  expiryDate: new Date(body.expiryDate),

  usageLimit:
    body.usageLimit === "" ||
    body.usageLimit === null ||
    body.usageLimit === undefined
      ? null
      : Number(body.usageLimit),
  status: body.status || "active",
});

// ==================================
// GET OFFERS
// ==================================

const getOffers = async (req, res) => {
  try {
    const filter = {};

    // Sub Admin can only access their own restaurant.
    if (req.userRole === "sub_admin") {
      filter.restaurant = req.restaurantId;
    }

    // Super Admin can optionally filter by restaurant.
    else if (req.userRole === "super_admin" && req.query.restaurantId) {
      if (!isValidId(req.query.restaurantId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid restaurant ID.",
        });
      }

      filter.restaurant = req.query.restaurantId;
    }

    const offers = await Offer.find(filter)
      .populate("restaurant", "restaurantName email status")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: offers.length,
      offers,
    });
  } catch (error) {
    console.error("Get Offers Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch offers.",
    });
  }
};

// ==================================
// CREATE OFFER
// ==================================

const createOffer = async (req, res) => {
  try {
    const validationError = validateOffer(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    let restaurantId;

    if (req.userRole === "sub_admin") {
      // Never accept a restaurant ID from Sub Admin input.
      restaurantId = req.restaurantId;
    } else if (req.userRole === "super_admin") {
      restaurantId = req.body.restaurantId;

      if (!restaurantId || !isValidId(restaurantId)) {
        return res.status(400).json({
          success: false,
          message: "Please select a valid restaurant.",
        });
      }
    } else {
      return res.status(403).json({
        success: false,
        message: "Unauthorized access.",
      });
    }

    const restaurant = await Restaurant.findById(restaurantId);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found.",
      });
    }

    if (restaurant.status !== "active") {
      return res.status(400).json({
        success: false,
        message: "Cannot create offers for an inactive restaurant.",
      });
    }

    const offer = await Offer.create({
      ...buildOfferData(req.body),
      restaurant: restaurantId,
      createdBy: req.userId,
      createdByRole: req.userRole,
    });

    const populatedOffer = await Offer.findById(offer._id)
      .populate("restaurant", "restaurantName email status");

    return res.status(201).json({
      success: true,
      message: "Offer created successfully.",
      offer: populatedOffer,
    });
  } catch (error) {
    console.error("Create Offer Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This coupon code already exists for this restaurant.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create offer.",
      error: error.message,
    });
  }
};

// ==================================
// UPDATE OFFER
// ==================================

const updateOffer = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid offer ID.",
      });
    }

    const validationError = validateOffer(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const filter = { _id: id };

    if (req.userRole === "sub_admin") {
      filter.restaurant = req.restaurantId;
    }

    const offer = await Offer.findOne(filter);

    if (!offer) {
      return res.status(404).json({
        success: false,
        message: "Offer not found or access denied.",
      });
    }

    // Prevent changing the restaurant association.
    Object.assign(offer, buildOfferData(req.body));

    await offer.save();

    const updatedOffer = await Offer.findById(offer._id)
      .populate("restaurant", "restaurantName email status");

    return res.status(200).json({
      success: true,
      message: "Offer updated successfully.",
      offer: updatedOffer,
    });
  } catch (error) {
    console.error("Update Offer Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This coupon code already exists for this restaurant.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update offer.",
      error: error.message,
    });
  }
};

// ==================================
// UPDATE OFFER STATUS
// ==================================

const updateOfferStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid offer ID.",
      });
    }

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid offer status.",
      });
    }

    const filter = { _id: id };

    if (req.userRole === "sub_admin") {
      filter.restaurant = req.restaurantId;
    }

    const offer = await Offer.findOneAndUpdate(
      filter,
      { $set: { status } },
      { new: true, runValidators: true }
    ).populate("restaurant", "restaurantName email status");

    if (!offer) {
      return res.status(404).json({
        success: false,
        message: "Offer not found or access denied.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Offer status updated successfully.",
      offer,
    });
  } catch (error) {
    console.error("Update Offer Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update offer status.",
    });
  }
};

// ==================================
// DELETE OFFER
// ==================================

const deleteOffer = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid offer ID.",
      });
    }

    const filter = { _id: id };

    if (req.userRole === "sub_admin") {
      filter.restaurant = req.restaurantId;
    }

    const offer = await Offer.findOneAndDelete(filter);

    if (!offer) {
      return res.status(404).json({
        success: false,
        message: "Offer not found or access denied.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Offer deleted successfully.",
    });
  } catch (error) {
    console.error("Delete Offer Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete offer.",
    });
  }
};

// ==================================
// EXPORT CONTROLLER FUNCTIONS
// ==================================

module.exports = {
  getOffers,
  createOffer,
  updateOffer,
  updateOfferStatus,
  deleteOffer,
};
