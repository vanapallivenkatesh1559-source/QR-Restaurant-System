const mongoose = require("mongoose");
const Order = require("../models/Order");
const Review = require("../models/Review");

const allowedStatuses = ["Published", "Hidden", "Flagged"];

const getRestaurantFilter = (req) => {
  if (req.reviewScope === "subAdmin") {
    return { restaurant: req.subAdmin.restaurantId };
  }

  if (req.query.restaurantId) {
    if (!mongoose.isValidObjectId(req.query.restaurantId)) {
      return null;
    }

    return { restaurant: req.query.restaurantId };
  }

  return {};
};

exports.getReviews = async (req, res) => {
  try {
    const filter = getRestaurantFilter(req);

    if (!filter) {
      return res.status(400).json({
        success: false,
        message: "Invalid restaurant ID.",
      });
    }

    const reviews = await Review.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: reviews.length,
      reviews: reviews.map((review) => ({
        ...review,
        id: String(review._id),
        reviewDate: review.createdAt,
      })),
    });
  } catch (error) {
    console.error("Get Reviews Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch reviews.",
    });
  }
};

exports.submitReview = async (req, res) => {
  try {
    const { orderId, phone, rating, comment } = req.body;

    if (
      !mongoose.isValidObjectId(orderId) ||
      typeof phone !== "string" ||
      !phone.trim() ||
      !Number.isInteger(Number(rating)) ||
      Number(rating) < 1 ||
      Number(rating) > 5 ||
      (comment !== undefined &&
        (typeof comment !== "string" || comment.length > 1000))
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid order, phone, rating, and comment are required.",
      });
    }

    const order = await Order.findById(orderId).populate(
      "restaurant",
      "status"
    );

    if (!order || !order.restaurant || order.restaurant.status !== "active") {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const normalizePhone = (value) => String(value || "").replace(/\D/g, "");

    if (normalizePhone(order.phone) !== normalizePhone(phone)) {
      return res.status(403).json({
        success: false,
        message: "The phone number does not match this order.",
      });
    }

    const review = await Review.create({
      restaurant: order.restaurant._id,
      order: order._id,
      orderId: order.orderId,
      customerName: order.customerName,
      tableNumber: order.tableNumber || "N/A",
      foodItems: order.items.map((item) => item.name),
      rating: Number(rating),
      comment: typeof comment === "string" ? comment.trim() : "",
    });

    return res.status(201).json({
      success: true,
      message: "Review submitted successfully.",
      review,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A review has already been submitted for this order.",
      });
    }

    console.error("Submit Review Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to submit review.",
    });
  }
};

exports.updateReviewStatus = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid review ID.",
      });
    }

    const { status } = req.body;

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be Published, Hidden, or Flagged.",
      });
    }

    const filter = { _id: req.params.id };

    if (req.reviewScope === "subAdmin") {
      filter.restaurant = req.subAdmin.restaurantId;
    }

    const review = await Review.findOneAndUpdate(
      filter,
      { $set: { status } },
      { returnDocument: "after", runValidators: true }
    ).lean();

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Review status updated.",
      review: { ...review, id: String(review._id) },
    });
  } catch (error) {
    console.error("Update Review Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update review status.",
    });
  }
};

exports.deleteReview = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid review ID.",
      });
    }

    const filter = { _id: req.params.id };

    if (req.reviewScope === "subAdmin") {
      filter.restaurant = req.subAdmin.restaurantId;
    }

    const review = await Review.findOneAndDelete(filter);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Review deleted.",
    });
  } catch (error) {
    console.error("Delete Review Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete review.",
    });
  }
};
