
import { Eye, CreditCard, Smartphone, Banknote } from "lucide-react";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getMethodIcon = (method) => {
  switch (method) {
    case "UPI":
      return <Smartphone size={16} />;
    case "Cash":
      return <Banknote size={16} />;
    case "Card":
      return <CreditCard size={16} />;
    default:
      return <CreditCard size={16} />;
  }
};

export default function PaymentsTable({
  payments = [],
  onView,
}) {
  if (payments.length === 0) {
    return (
      <div className="payment-table-empty">
        <CreditCard size={38} />
        <h3>No transactions found</h3>
        <p>Try changing your search or filter criteria.</p>
      </div>
    );
  }

  return (
    <div className="payment-table-card">
      <div className="payment-table-heading">
        <div>
          <h3>Transaction History</h3>
          <p>
            Showing {payments.length} transaction
            {payments.length !== 1 ? "s" : ""}
          </p>
        </div>
      </div>

      <div className="payment-table-responsive">
        <table className="payment-table">
          <thead>
            <tr>
              <th>Transaction</th>
              <th>Customer</th>
              <th>Restaurant / Branch</th>
              <th>Table</th>
              <th>Payment Method</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Date & Time</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {payments.map((payment) => (
              <tr key={payment.id}>
                <td>
                  <div className="payment-transaction-info">
                    <strong>
                      {payment.transactionId !== "-"
                        ? payment.transactionId
                        : payment.orderId}
                    </strong>
                    <span>{payment.orderId}</span>
                  </div>
                </td>

                <td>
                  <span className="payment-customer-name">
                    {payment.customerName}
                  </span>
                </td>

                <td>
                  <div className="payment-restaurant-info">
                    <strong>{payment.restaurant}</strong>
                    <span>{payment.branch}</span>
                  </div>
                </td>

                <td>
                  <span className="payment-table-number">
                    {payment.tableNumber}
                  </span>
                </td>

                <td>
                  <div className="payment-method">
                    {getMethodIcon(payment.paymentMethod)}
                    <span>{payment.paymentMethod}</span>
                  </div>
                </td>

                <td>
                  <strong className="payment-amount">
                    {formatCurrency(payment.amount)}
                  </strong>
                </td>

                <td>
                  <span
                    className={`payment-status-badge ${String(
                      payment.paymentStatus || ""
                    ).toLowerCase()}`}
                  >
                    {payment.paymentStatus}
                  </span>
                </td>

                <td>
                  <span className="payment-date">
                    {formatDate(payment.paymentDate)}
                  </span>
                </td>

                <td>
                  <button
                    type="button"
                    className="payment-view-btn"
                    title="View payment details"
                    onClick={() => onView(payment)}
                  >
                    <Eye size={17} />
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
