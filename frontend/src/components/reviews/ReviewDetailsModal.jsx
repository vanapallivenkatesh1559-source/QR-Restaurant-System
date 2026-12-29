
import {
  X,
  Star,
  UserRound,
  ShoppingBag,
  CalendarDays,
  MessageSquare,
  Flag,
  Eye,
  EyeOff,
} from "lucide-react";

const ReviewDetailsModal = ({
  review,
  onClose,
  onStatusChange,
}) => {
  if (!review) return null;

  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "—";

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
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

  return (
    <div
      className="review-modal-overlay"
      onClick={onClose}
    >
      <div
        className="review-details-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="review-modal-header">
          <div>
            <h2>Review Details</h2>
            <p>Customer feedback information</p>
          </div>

          <button
            type="button"
            className="review-modal-close"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        <div className="review-modal-body">
          <div className="review-modal-customer">
            <div className="review-modal-avatar">
              {review.customerName?.charAt(0)?.toUpperCase() || "C"}
            </div>

            <div>
              <h3>{review.customerName || "Unknown Customer"}</h3>
              <span>{review.id}</span>
            </div>

            <span
              className={`review-status-badge ${getStatusClass(
                review.status
              )}`}
            >
              {review.status || "Published"}
            </span>
          </div>

          <div className="review-modal-rating">
            <div className="review-stars">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  size={21}
                  className={
                    star <= Number(review.rating)
                      ? "review-star-filled"
                      : "review-star-empty"
                  }
                />
              ))}
            </div>

            <strong>{review.rating}/5 Rating</strong>
          </div>

          <div className="review-detail-grid">
            <div className="review-detail-item">
              <ShoppingBag size={18} />
              <div>
                <span>Order ID</span>
                <strong>{review.orderId || "—"}</strong>
              </div>
            </div>

            <div className="review-detail-item">
              <UserRound size={18} />
              <div>
                <span>Table Number</span>
                <strong>{review.tableNumber || "—"}</strong>
              </div>
            </div>

            <div className="review-detail-item">
              <CalendarDays size={18} />
              <div>
                <span>Review Date</span>
                <strong>{formatDate(review.reviewDate)}</strong>
              </div>
            </div>

            <div className="review-detail-item">
              <MessageSquare size={18} />
              <div>
                <span>Rating</span>
                <strong>{review.rating} out of 5</strong>
              </div>
            </div>
          </div>

          <div className="review-detail-section">
            <h4>Food Items Ordered</h4>

            <div className="review-food-items">
              {Array.isArray(review.foodItems) ? (
                review.foodItems.length > 0 ? (
                  review.foodItems.map((item, index) => (
                    <span key={`${item}-${index}`}>{item}</span>
                  ))
                ) : (
                  <span>No food items available</span>
                )
              ) : (
                <span>{review.foodItems || "No food items available"}</span>
              )}
            </div>
          </div>

          <div className="review-detail-section">
            <h4>Customer Comment</h4>

            <div className="review-full-comment">
              {review.comment || "No comment provided by the customer."}
            </div>
          </div>
        </div>

        <div className="review-modal-footer">
          {review.status === "Published" ? (
            <button
              type="button"
              className="review-modal-action hide"
              onClick={() => onStatusChange?.(review.id, "Hidden")}
            >
              <EyeOff size={16} />
              Hide Review
            </button>
          ) : (
            <button
              type="button"
              className="review-modal-action publish"
              onClick={() => onStatusChange?.(review.id, "Published")}
            >
              <Eye size={16} />
              Publish Review
            </button>
          )}

          {review.status !== "Flagged" && (
            <button
              type="button"
              className="review-modal-action flag"
              onClick={() => onStatusChange?.(review.id, "Flagged")}
            >
              <Flag size={16} />
              Flag Review
            </button>
          )}

          <button
            type="button"
            className="review-modal-action cancel"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReviewDetailsModal;
