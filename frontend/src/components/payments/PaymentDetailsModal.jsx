
import { useEffect, useState } from "react";
import {
  X,
  CreditCard,
  Smartphone,
  Banknote,
  Receipt,
  User,
  Store,
  CalendarDays,
  Hash,
  CheckCircle2,
  Clock,
  XCircle,
  Save,
} from "lucide-react";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

function DetailItem({ icon: Icon, label, value }) {
  return (
    <div className="payment-detail-item">
      <div className="payment-detail-icon">
        <Icon size={17} />
      </div>

      <div className="payment-detail-text">
        <span>{label}</span>
        <strong>{value || "—"}</strong>
      </div>
    </div>
  );
}

export default function PaymentDetailsModal({
  payment,
  onClose,
  onUpdate,
  canUpdate = false,
}) {
  const [paymentStatus, setPaymentStatus] = useState(
    payment?.paymentStatus || "Pending"
  );

  useEffect(() => {
    setPaymentStatus(payment?.paymentStatus || "Pending");
  }, [payment]);

  useEffect(() => {
    if (!payment) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [payment, onClose]);

  if (!payment) return null;

  const hasChanges =
    paymentStatus !== payment.paymentStatus;

  const getStatusIcon = () => {
    switch (paymentStatus) {
      case "Paid":
        return <CheckCircle2 size={18} />;
      case "Failed":
        return <XCircle size={18} />;
      default:
        return <Clock size={18} />;
    }
  };

  const handleSave = () => {
    if (hasChanges) {
      onUpdate(payment.id, {
        paymentStatus,
      });
    }
  };

  return (
    <div
      className="payment-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="payment-details-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-modal-title"
      >
        <div className="payment-modal-header">
          <div>
            <div className="payment-modal-heading-icon">
              <Receipt size={21} />
            </div>

            <div>
              <h2 id="payment-modal-title">
                Payment Details
              </h2>
              <p>{payment.id}</p>
            </div>
          </div>

          <button
            type="button"
            className="payment-modal-close"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        <div className="payment-modal-body">
          <div className="payment-amount-summary">
            <span>Transaction Amount</span>
            <h2>{formatCurrency(payment.amount)}</h2>

            <span
              className={`payment-status-badge ${String(
                paymentStatus
              ).toLowerCase()}`}
            >
              {getStatusIcon()}
              {paymentStatus}
            </span>
          </div>

          <div className="payment-details-section">
            <h3>Transaction Information</h3>

            <div className="payment-details-grid">
              <DetailItem
                icon={Hash}
                label="Transaction ID"
                value={payment.transactionId}
              />

              <DetailItem
                icon={Receipt}
                label="Order ID"
                value={payment.orderId}
              />

              <DetailItem
                icon={CalendarDays}
                label="Payment Date"
                value={formatDate(payment.paymentDate)}
              />

              <DetailItem
                icon={
                  payment.paymentMethod === "UPI"
                    ? Smartphone
                    : payment.paymentMethod === "Cash"
                    ? Banknote
                    : CreditCard
                }
                label="Payment Method"
                value={payment.paymentMethod}
              />
            </div>
          </div>

          <div className="payment-details-section">
            <h3>Customer Information</h3>

            <div className="payment-details-grid">
              <DetailItem
                icon={User}
                label="Customer Name"
                value={payment.customerName}
              />

              <DetailItem
                icon={Store}
                label="Restaurant"
                value={payment.restaurant}
              />

              <DetailItem
                icon={Store}
                label="Branch"
                value={payment.branch}
              />

              <DetailItem
                icon={Hash}
                label="Table Number"
                value={payment.tableNumber}
              />
            </div>
          </div>

          <div className="payment-status-update">
            <div>
              <h3>Payment Status</h3>
              <p>
                {canUpdate
                  ? "Mark a verified offline payment as received."
                  : "Online payment status is verified by Razorpay."}
              </p>
            </div>

            <select
              value={paymentStatus}
              disabled={!canUpdate || paymentStatus === "Paid"}
              onChange={(event) =>
                setPaymentStatus(event.target.value)
              }
            >
              <option value="Pending">Pending</option>
              <option value="Paid">Paid</option>
            </select>
          </div>

          {payment.notes && (
            <div className="payment-notes">
              <strong>Notes</strong>
              <p>{payment.notes}</p>
            </div>
          )}
        </div>

        <div className="payment-modal-footer">
          <button
            type="button"
            className="payment-cancel-btn"
            onClick={onClose}
          >
            Close
          </button>

          <button
            type="button"
            className="payment-save-btn"
            onClick={handleSave}
            disabled={!canUpdate || !hasChanges}
          >
            <Save size={16} />
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
