
import {
  X,
  MapPin,
  Phone,
  Receipt,
  CreditCard,
} from "lucide-react";

const currency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

const formatDate = (date) => {
  if (!date || Number.isNaN(new Date(date).getTime())) {
    return "-";
  }

  return new Date(date).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const STATUSES = [
  "Pending",
  "Preparing",
  "Ready",
  "Completed",
  "Cancelled",
];

export default function OrderDetailsModal({
  order,
  onClose,
  onStatusChange,
}) {
  if (!order) return null;

  return (
    <div className="order-modal-overlay" onClick={onClose}>
      <div
        className="order-details-modal"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="order-modal-header">
          <div>
            <span className="order-modal-label">ORDER DETAILS</span>
            <h2>{order.orderId || order.id}</h2>
            <p>{formatDate(order.date)}</p>
          </div>

          <button
            className="order-modal-close"
            onClick={onClose}
            aria-label="Close order details"
          >
            <X size={21} />
          </button>
        </div>

        <div className="order-modal-content">
          <div className="order-info-section">
            <h3>
              <Phone size={17} /> Customer Information
            </h3>

            <div className="order-info-grid">
              <div>
                <span>Customer Name</span>
                <strong>{order.customer || "Guest"}</strong>
              </div>

              <div>
                <span>Phone Number</span>
                <strong>{order.phone || "-"}</strong>
              </div>
            </div>
          </div>

          <div className="order-info-section">
            <h3>
              <MapPin size={17} /> Restaurant Information
            </h3>

            <div className="order-info-grid">
              <div>
                <span>Restaurant</span>
                <strong>{order.restaurant || "-"}</strong>
              </div>

              <div>
                <span>Branch</span>
                <strong>{order.branch || "-"}</strong>
              </div>

              <div>
                <span>Table Number</span>
                <strong>{order.table || "-"}</strong>
              </div>

              <div>
                <span>Order Type</span>
                <strong>{order.orderType || "-"}</strong>
              </div>
            </div>
          </div>

          <div className="order-info-section">
            <h3>
              <Receipt size={17} /> Ordered Items
            </h3>

            <div className="order-detail-items">
              {(order.items || []).map((item, index) => (
                <div className="order-detail-item" key={index}>
                  <div>
                    <strong>{item.name}</strong>
                    <span>
                      Qty: {item.quantity} × {currency(item.price)}
                    </span>
                  </div>

                  <strong>
                    {currency(item.quantity * item.price)}
                  </strong>
                </div>
              ))}
            </div>

            <div className="order-detail-total">
              <span>Total Amount</span>
              <strong>{currency(order.total)}</strong>
            </div>
          </div>

          <div className="order-info-section">
            <h3>
              <CreditCard size={17} /> Payment Information
            </h3>

            <div className="order-info-grid">
              <div>
                <span>Payment Method</span>
                <strong>{order.paymentMethod || "-"}</strong>
              </div>

              <div>
                <span>Payment Status</span>
                <strong>{order.paymentStatus || "Pending"}</strong>
              </div>
            </div>
          </div>

          <div className="order-modal-actions">
            <label>
              Update Order Status

              <select
                value={order.status || "Pending"}
                onChange={(event) =>
                  onStatusChange(order.id, event.target.value)
                }
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
