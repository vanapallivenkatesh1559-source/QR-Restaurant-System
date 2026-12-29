
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  CheckCircle,
  ShoppingBag,
  Clock,
  MapPin,
  ArrowLeft,
  Utensils,
  User,
  Phone,
  CreditCard,
  Star,
  MessageCircle,
} from "lucide-react";

import { submitReview } from "../../services/reviewService";
import "./OrderSuccess.css";

const OrderSuccess = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const order = location.state?.order;
  const qrToken = location.state?.qrToken || "";
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  // HANDLE MISSING ORDER
  if (!order) {
    return (
      <div className="order-success-page">
        <div className="order-success-card">
          <ShoppingBag size={45} />

          <h2>Order details unavailable</h2>

          <p>
            Please return to the menu to start a new order.
          </p>

          <button
            className="success-menu-button"
            onClick={() => navigate("/menu")}
          >
            <ArrowLeft size={17} />
            Back to Menu
          </button>
        </div>
      </div>
    );
  }

  // SUPPORT CUSTOMER AS STRING OR OBJECT
  const customerName =
    typeof order.customer === "object" &&
    order.customer !== null
      ? order.customer.name || order.customerName || "Customer"
      : order.customer || order.customerName || "Customer";

  const customerPhone =
    typeof order.customer === "object" &&
    order.customer !== null
      ? order.customer.phone || order.phone || "Not provided"
      : order.phone || "Not provided";

  const customerNotes =
    typeof order.customer === "object" &&
    order.customer !== null
      ? order.customer.notes || order.notes || ""
      : order.notes || "";

  const orderItems = Array.isArray(order.items)
    ? order.items
    : [];

  const orderTotal = Number(order.total) || 0;

  const orderDateValue =
    order.createdAt || order.date;

  const orderDate = orderDateValue
    ? new Date(orderDateValue)
    : null;

  const validDate =
    orderDate &&
    !Number.isNaN(orderDate.getTime());

  const formattedDate = validDate
    ? orderDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "Not available";

  const formattedTime = validDate
    ? orderDate.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Not available";

  const paymentLabel =
    order.paymentMethod === "Online"
      ? "Online Payment"
      : order.paymentMethod === "UPI"
      ? "UPI"
      : order.paymentMethod === "Cash"
      ? "Cash"
      : "Cash / Pay at Counter";

  const tableNumber =
    order.tableNumber || order.table || "T01";
  const whatsappStatus = order.whatsappNotificationStatus;
  const whatsappMessage = !order.whatsappOptIn
    ? ""
    : whatsappStatus === "accepted"
      ? "WhatsApp accepted your order confirmation for delivery."
      : whatsappStatus === "not_configured"
        ? "Your order is placed, but WhatsApp confirmation is not configured yet."
        : whatsappStatus === "failed" ||
            whatsappStatus === "status_unavailable"
          ? "Your order is placed, but the WhatsApp confirmation could not be sent."
          : "Your WhatsApp confirmation is being processed.";

  // RETURN TO SAME TABLE MENU
  const handleBackToMenu = () => {
    const params = new URLSearchParams({
      table: tableNumber,
      qr: qrToken,
    });
    navigate(`/menu?${params.toString()}`);
  };

  const handleReviewSubmit = async (event) => {
    event.preventDefault();
    setReviewError("");
    setReviewSubmitting(true);

    try {
      await submitReview({
        orderId: order.id,
        phone: customerPhone,
        rating,
        comment,
      });
      setReviewSubmitted(true);
    } catch (error) {
      setReviewError(error.message || "Unable to submit your review.");
    } finally {
      setReviewSubmitting(false);
    }
  };

  return (
    <div className="order-success-page">
      <div className="order-success-card">

        {/* SUCCESS ICON */}
        <div className="success-icon">
          <CheckCircle size={48} />
        </div>

        <span className="success-label">
          ORDER CONFIRMATION
        </span>

        <h1>Thank You!</h1>

        <h2>Your order has been placed.</h2>

        <p className="success-message">
          Your food order has been received by the restaurant.
        </p>

        {whatsappMessage && (
          <div
            className={`success-whatsapp ${
              whatsappStatus === "accepted" ? "sent" : "warning"
            }`}
            role="status"
          >
            <MessageCircle size={18} />
            <span>{whatsappMessage}</span>
          </div>
        )}

        {/* ORDER ID */}
        <div className="success-order-id">
          <span>ORDER ID</span>

          <strong>
            {order.orderId || order.id || "Not available"}
          </strong>
        </div>

        {/* ORDER INFORMATION */}
        <div className="success-details">

          <div>
            <User size={19} />
            <span>Customer</span>
            <strong>{customerName}</strong>
          </div>

          <div>
            <Phone size={19} />
            <span>Mobile Number</span>
            <strong>{customerPhone}</strong>
          </div>

          <div>
            <MapPin size={19} />
            <span>Table</span>
            <strong>{tableNumber}</strong>
          </div>

          <div>
            <Clock size={19} />
            <span>Order Status</span>
            <strong>{order.status || "Pending"}</strong>
          </div>

          <div>
            <CreditCard size={19} />
            <span>Payment Method</span>
            <strong>{paymentLabel}</strong>
          </div>

          <div>
            <Clock size={19} />
            <span>Order Date</span>
            <strong>{formattedDate}</strong>
          </div>

        </div>

        {/* CUSTOMER NOTES */}
        {customerNotes && (
          <div className="success-message">
            <strong>Special Instructions: </strong>
            {customerNotes}
          </div>
        )}

        {/* ORDER ITEMS */}
        <div className="success-items">
          <h3>
            <Utensils size={18} />
            Ordered Items
          </h3>

          {orderItems.length === 0 ? (
            <p>No order items available.</p>
          ) : (
            orderItems.map((item, index) => (
              <div
                className="success-item"
                key={item.id ?? index}
              >
                <div>
                  <strong>
                    {item.name || item.foodName || "Food Item"}
                  </strong>

                  <small>
                    Quantity: {Number(item.quantity) || 1}
                  </small>
                </div>

                <strong>
                  ₹
                  {(
                    (Number(item.price) || 0) *
                    (Number(item.quantity) || 1)
                  ).toFixed(2)}
                </strong>
              </div>
            ))
          )}
        </div>

        {/* TOTAL */}
        <div className="success-total">
          <span>Total Amount</span>

          <strong>
            ₹{orderTotal.toFixed(2)}
          </strong>
        </div>

        {/* PAYMENT STATUS */}
        <div className="success-payment-info">
          {order.paymentStatus === "Paid"
            ? <CheckCircle size={17} />
            : <Clock size={17} />}

          <span>
            {order.paymentStatus === "Paid"
              ? "Payment received successfully."
              : order.paymentMethod === "Online"
                ? "Online payment is pending confirmation. Please contact restaurant staff before ordering again."
                : "Please pay at the restaurant counter."}
          </span>
        </div>

        {/* ORDER TIME */}
        <p className="success-message">
          Order placed at: {formattedTime}
        </p>

        {order.id && customerPhone !== "Not provided" && (
          <section className="success-review">
            <h3>How was your experience?</h3>
            {reviewSubmitted ? (
              <p role="status">Thank you! Your review has been submitted.</p>
            ) : (
              <form onSubmit={handleReviewSubmit}>
                <div className="success-review-rating" aria-label={`Rating: ${rating} out of 5`}>
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      type="button"
                      key={value}
                      aria-label={`Rate ${value} out of 5`}
                      aria-pressed={rating === value}
                      onClick={() => setRating(value)}
                    >
                      <Star
                        size={22}
                        fill={value <= rating ? "currentColor" : "none"}
                      />
                    </button>
                  ))}
                </div>
                <label>
                  Comment (optional)
                  <textarea
                    value={comment}
                    onChange={(event) => setComment(event.target.value)}
                    maxLength={1000}
                    rows={3}
                  />
                </label>
                {reviewError && (
                  <p className="success-review-error" role="alert">
                    {reviewError}
                  </p>
                )}
                <button
                  className="success-menu-button"
                  type="submit"
                  disabled={reviewSubmitting}
                >
                  {reviewSubmitting ? "Submitting..." : "Submit review"}
                </button>
              </form>
            )}
          </section>
        )}

        {/* BACK TO MENU */}
        <button
          className="success-menu-button"
          onClick={handleBackToMenu}
        >
          <ArrowLeft size={17} />
          Back to Menu
        </button>

      </div>
    </div>
  );
};

export default OrderSuccess;
