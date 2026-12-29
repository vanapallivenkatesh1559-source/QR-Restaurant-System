
import {
  Eye,
  EyeOff,
  Flag,
  Trash2,
  Star,
  MessageSquare,
} from "lucide-react";

const ReviewsTable = ({
  reviews = [],
  loading = false,
  onView,
  onStatusChange,
  onDelete,
}) => {
  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "—";

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getStatusClass = (status) => {
    switch (status) {
      case "Published":
        return "published";

      case "Hidden":
        return "hidden";

      case "Flagged":
        return "flagged";

      default:
        return "default";
    }
  };

  const handleDelete = (review) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete the review from ${review.customerName}?`
    );

    if (confirmed) {
      onDelete?.(review.id);
    }
  };

  if (loading) {
    return (
      <div className="reviews-empty-state" role="status">
        Loading reviews...
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <div className="reviews-empty-state">
        <MessageSquare size={36} />
        <h3>No reviews found</h3>
        <p>Customer reviews will appear here after customers submit them.</p>
      </div>
    );
  }

  return (
    <div className="reviews-table-card">
      <div className="reviews-table-header">
        <div>
          <h3>Customer Reviews</h3>
          <p>View and manage customer feedback</p>
        </div>

        <span className="reviews-count">
          {reviews.length} Reviews
        </span>
      </div>

      <div className="reviews-table-wrapper">
        <table className="reviews-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Order Details</th>
              <th>Rating</th>
              <th>Review</th>
              <th>Date</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {reviews.map((review) => (
              <tr key={review.id}>
                <td>
                  <div className="review-customer-cell">
                    <div className="review-avatar">
                      {review.customerName?.charAt(0)?.toUpperCase() || "C"}
                    </div>

                    <div className="review-customer-info">
                      <strong>{review.customerName || "Unknown Customer"}</strong>
                      <span>{review.id}</span>
                    </div>
                  </div>
                </td>

                <td>
                  <div className="review-order-info">
                    <strong>{review.orderId || "—"}</strong>
                    <span>Table {review.tableNumber || "—"}</span>
                    <small>
                      {Array.isArray(review.foodItems)
                        ? review.foodItems.join(", ")
                        : review.foodItems || "—"}
                    </small>
                  </div>
                </td>

                <td>
                  <div className="review-rating">
                    <div className="review-stars">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          size={14}
                          className={
                            star <= Number(review.rating)
                              ? "review-star-filled"
                              : "review-star-empty"
                          }
                        />
                      ))}
                    </div>

                    <strong>{review.rating}/5</strong>
                  </div>
                </td>

                <td>
                  <div className="review-comment-cell">
                    {review.comment || "No comment provided"}
                  </div>
                </td>

                <td>
                  <span className="review-date">
                    {formatDate(review.reviewDate)}
                  </span>
                </td>

                <td>
                  <span
                    className={`review-status-badge ${getStatusClass(
                      review.status
                    )}`}
                  >
                    {review.status || "Published"}
                  </span>
                </td>

                <td>
                  <div className="review-actions">
                    <button
                      type="button"
                      className="review-action-btn view"
                      title="View review details"
                      onClick={() => onView?.(review)}
                    >
                      <Eye size={16} />
                    </button>

                    {review.status === "Published" ? (
                      <button
                        type="button"
                        className="review-action-btn hide"
                        title="Hide review"
                        onClick={() =>
                          onStatusChange?.(review.id, "Hidden")
                        }
                      >
                        <EyeOff size={16} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="review-action-btn publish"
                        title="Publish review"
                        onClick={() =>
                          onStatusChange?.(review.id, "Published")
                        }
                      >
                        <Eye size={16} />
                      </button>
                    )}

                    <button
                      type="button"
                      className="review-action-btn flag"
                      title="Flag review"
                      disabled={review.status === "Flagged"}
                      onClick={() =>
                        onStatusChange?.(review.id, "Flagged")
                      }
                    >
                      <Flag size={16} />
                    </button>

                    <button
                      type="button"
                      className="review-action-btn delete"
                      title="Delete review"
                      onClick={() => handleDelete(review)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ReviewsTable;
