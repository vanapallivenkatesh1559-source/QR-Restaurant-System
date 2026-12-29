
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Download,
  RefreshCw,
  CreditCard,
  IndianRupee,
} from "lucide-react";

import PaymentStats from "../../../components/payments/PaymentStats";
import PaymentFilters from "../../../components/payments/PaymentFilters";
import PaymentsTable from "../../../components/payments/PaymentsTable";
import PaymentDetailsModal from "../../../components/payments/PaymentDetailsModal";

import {
  getPayments,
  updatePayment,
} from "../../../services/paymentService";

import "../../../styles/Payments.css";

const initialFilters = {
  restaurant: "All",
  paymentMethod: "All",
  paymentStatus: "All",
  startDate: "",
  endDate: "",
};

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState(initialFilters);
  const [selectedPayment, setSelectedPayment] = useState(null);

  const loadPayments = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) setRefreshing(true);
      setError("");

      const records = await getPayments();
      setPayments(Array.isArray(records) ? records : []);
      setSelectedPayment((previous) =>
        previous
          ? records.find((payment) => payment.id === previous.id) || null
          : null
      );
    } catch (loadError) {
      console.error("Load payments error:", loadError);
      setError(
        loadError.message || "Unable to load payment records from the server."
      );
      setPayments([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadPayments();
    const interval = setInterval(() => loadPayments(false), 15000);
    return () => clearInterval(interval);
  }, [loadPayments]);

  // Filter transactions
  const filteredPayments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return payments.filter((payment) => {
      const matchesSearch =
        !query ||
        [
          payment.id,
          payment.orderId,
          payment.transactionId,
          payment.customerName,
          payment.restaurant,
          payment.branch,
          payment.tableNumber,
        ]
          .filter(Boolean)
          .some((value) =>
            String(value).toLowerCase().includes(query)
          );

      const matchesRestaurant =
        filters.restaurant === "All" ||
        payment.restaurant === filters.restaurant;

      const matchesMethod =
        filters.paymentMethod === "All" ||
        payment.paymentMethod === filters.paymentMethod;

      const matchesStatus =
        filters.paymentStatus === "All" ||
        payment.paymentStatus === filters.paymentStatus;

      const paymentDate = payment.paymentDate
        ? new Date(payment.paymentDate)
        : null;

      const startDate = filters.startDate
        ? new Date(`${filters.startDate}T00:00:00`)
        : null;

      const endDate = filters.endDate
        ? new Date(`${filters.endDate}T23:59:59.999`)
        : null;

      const matchesStartDate =
        !startDate ||
        (paymentDate &&
          !Number.isNaN(paymentDate.getTime()) &&
          paymentDate >= startDate);

      const matchesEndDate =
        !endDate ||
        (paymentDate &&
          !Number.isNaN(paymentDate.getTime()) &&
          paymentDate <= endDate);

      return (
        matchesSearch &&
        matchesRestaurant &&
        matchesMethod &&
        matchesStatus &&
        matchesStartDate &&
        matchesEndDate
      );
    });
  }, [payments, searchQuery, filters]);

  // Reset filters
  const resetFilters = () => {
    setSearchQuery("");
    setFilters(initialFilters);
  };

  // View payment details
  const handleViewPayment = (payment) => {
    setSelectedPayment(payment);
  };

  // Update payment status
  const handleUpdatePayment = async (id, updatedData) => {
    try {
      await updatePayment(id, updatedData);
      await loadPayments(false);
      setSelectedPayment(null);
    } catch (updateError) {
      console.error("Update payment error:", updateError);
      setError(
        updateError.message || "Unable to update payment status."
      );
    }
  };

  // Export filtered payments to CSV
  const handleExportCSV = () => {
    if (filteredPayments.length === 0) {
      alert("No payment records available to export.");
      return;
    }

    const headers = [
      "Payment ID",
      "Order ID",
      "Transaction ID",
      "Customer Name",
      "Restaurant",
      "Branch",
      "Table Number",
      "Payment Method",
      "Amount",
      "Payment Status",
      "Payment Date",
      "Notes",
    ];

    const rows = filteredPayments.map((payment) => [
      payment.id,
      payment.orderId,
      payment.transactionId,
      payment.customerName,
      payment.restaurant,
      payment.branch,
      payment.tableNumber,
      payment.paymentMethod,
      payment.amount,
      payment.paymentStatus,
      payment.paymentDate,
      payment.notes,
    ]);

    const escapeCSV = (value) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csvContent = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(",")),
    ].join("\n");

    const blob = new Blob(
      ["\uFEFF" + csvContent],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "qr-restaurant-payments.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  // Calculate filtered amount for page summary
  const filteredCollectedAmount = filteredPayments
    .filter((payment) => payment.paymentStatus === "Paid")
    .reduce(
      (total, payment) =>
        total + Number(payment.amount || 0),
      0
    );

  return (
    <div className="payments-page">
      {/* Page Header */}
      <div className="payments-page-header">
        <div className="payments-header-content">
          <div className="payments-title-icon">
            <CreditCard size={24} />
          </div>

          <div>
            <h1>Payments & Transactions</h1>
            <p>
              Monitor customer payments across all restaurants
              and branches.
            </p>
          </div>
        </div>

        <div className="payments-header-actions">
          <button
            type="button"
            className="payments-reset-btn"
            onClick={() => loadPayments()}
            disabled={refreshing}
          >
            <RefreshCw size={16} />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>

          <button
            type="button"
            className="payments-export-btn"
            onClick={handleExportCSV}
          >
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>

      {error && (
        <p className="payments-error" role="alert">
          {error}
        </p>
      )}

      {/* Payment Statistics */}
      <PaymentStats payments={payments} />

      {/* Collection Summary */}
      <div className="payments-collection-summary">
        <div className="payments-collection-icon">
          <IndianRupee size={21} />
        </div>

        <div>
          <span>Collected Amount in Current Filter</span>
          <h2>
            {new Intl.NumberFormat("en-IN", {
              style: "currency",
              currency: "INR",
              maximumFractionDigits: 0,
            }).format(filteredCollectedAmount)}
          </h2>
        </div>

        <span className="payments-collection-count">
          {filteredPayments.length} transactions
        </span>
      </div>

      {/* Payment Filters */}
      <PaymentFilters
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        filters={filters}
        setFilters={setFilters}
        onReset={resetFilters}
        payments={payments}
      />

      {/* Transactions Table */}
      {loading ? (
        <div className="payment-table-empty">Loading payment records...</div>
      ) : (
        <PaymentsTable
          payments={filteredPayments}
          onView={handleViewPayment}
        />
      )}

      {/* Payment Details Modal */}
      {selectedPayment && (
        <PaymentDetailsModal
          payment={selectedPayment}
          onClose={() => setSelectedPayment(null)}
          onUpdate={handleUpdatePayment}
          canUpdate={["COD", "Cash", "UPI"].includes(selectedPayment.paymentMethod)}
        />
      )}
    </div>
  );
}
