
import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Star } from "lucide-react";

import {
  getReviews,
  updateReview,
  deleteReview,
} from "../../../services/reviewService";

import { ReviewStats } from "../../../components/reviews/ReviewStats";
import ReviewFilters from "../../../components/reviews/ReviewFilters";
import ReviewsTable from "../../../components/reviews/ReviewsTable";
import ReviewDetailsModal from "../../../components/reviews/ReviewDetailsModal";

import "../../../styles/Reviews.css";

const initialFilters = {
  rating: "All",
  status: "All",
  tableNumber: "All",
};

const Reviews = () => {
  const [reviews, setReviews] = useState([]);
  const [selectedReview, setSelectedReview] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState(initialFilters);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      setReviews(await getReviews());
    } catch (error) {
      console.error("Error loading reviews:", error);
      setReviews([]);
      setError(error.message || "Unable to load reviews.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  // Search and filter reviews
  const filteredReviews = useMemo(() => {
    return reviews.filter((review) => {
      const search = searchQuery.toLowerCase().trim();

      const customerName = String(review.customerName || "").toLowerCase();
      const orderId = String(review.orderId || "").toLowerCase();
      const comment = String(review.comment || "").toLowerCase();
      const reviewId = String(review.id || "").toLowerCase();

      const matchesSearch =
        !search ||
        customerName.includes(search) ||
        orderId.includes(search) ||
        comment.includes(search) ||
        reviewId.includes(search);

      const matchesRating =
        filters.rating === "All" ||
        String(review.rating) === String(filters.rating);

      const matchesStatus =
        filters.status === "All" ||
        review.status === filters.status;

      const matchesTable =
        filters.tableNumber === "All" ||
        review.tableNumber === filters.tableNumber;

      return (
        matchesSearch &&
        matchesRating &&
        matchesStatus &&
        matchesTable
      );
    });
  }, [reviews, searchQuery, filters]);

  // Update review status
  const handleStatusChange = async (id, status) => {
    try {
      const updatedReview = await updateReview(id, { status });
      setReviews((current) =>
        current.map((review) =>
          review.id === id ? { ...review, ...updatedReview, status } : review
        )
      );

      setSelectedReview((current) =>
        current?.id === id
          ? { ...current, status }
          : current
      );
    } catch (error) {
      console.error("Error updating review:", error);
      setError(error.message || "Unable to update review status.");
    }
  };

  // Delete review
  const handleDelete = async (id) => {
    try {
      await deleteReview(id);
      setReviews((current) =>
          current.filter((review) => review.id !== id)
      );

      if (selectedReview?.id === id) {
        setSelectedReview(null);
      }
    } catch (error) {
      console.error("Error deleting review:", error);
      setError(error.message || "Unable to delete review.");
    }
  };

  // Reset filters only
  const handleFilterReset = () => {
    setSearchQuery("");
    setFilters(initialFilters);
  };

  return (
    <div className="reviews-page">

      {/* Page Header */}
      <div className="reviews-page-header">
        <div className="reviews-page-title">
          <div className="reviews-title-icon">
            <Star size={23} />
          </div>

          <div>
            <h1>Customer Reviews & Ratings</h1>
            <p>
              Monitor customer feedback and manage submitted reviews.
            </p>
          </div>
        </div>

        <button
          type="button"
          className="reviews-reset-btn"
          onClick={loadReviews}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh Reviews
        </button>
      </div>

      {error && (
        <div className="reviews-error" role="alert">
          {error}
        </div>
      )}

      {/* Review Statistics */}
      <ReviewStats reviews={reviews} />

      {/* Review Filters */}
      <ReviewFilters
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        filters={filters}
        setFilters={setFilters}
        onReset={handleFilterReset}
      />

      {/* Reviews Table */}
      <ReviewsTable
        reviews={filteredReviews}
        loading={loading}
        onView={setSelectedReview}
        onStatusChange={handleStatusChange}
        onDelete={handleDelete}
      />

      {/* Review Details Modal */}
      {selectedReview && (
        <ReviewDetailsModal
          review={selectedReview}
          onClose={() => setSelectedReview(null)}
          onStatusChange={handleStatusChange}
        />
      )}

    </div>
  );
};

export default Reviews;
