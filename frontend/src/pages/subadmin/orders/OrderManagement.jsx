
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  ShoppingBag,
  Clock,
  ChefHat,
  CheckCircle,
  XCircle,
  IndianRupee,
  Search,
  Eye,
  Download,
  RefreshCw,
} from "lucide-react";

import {
  getRestaurantOrders,
  updateRestaurantOrderStatus,
} from "../../../services/orderService";

import OrderDetailsModal from "../../superadmin/orders/OrderDetails";

import "../../../styles/OrderManagement.css";

const STATUSES = [
  "Pending",
  "Preparing",
  "Ready",
  "Completed",
  "Cancelled",
];

const PAYMENT_STATUSES = ["Paid", "Pending", "Refunded"];

const currency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const formatDate = (date) => {
  if (!date) return "-";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "-";

  return parsedDate.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const escapeCSV = (value) =>
  `"${String(value ?? "").replace(/"/g, '""')}"`;

export default function SubAdminOrderManagement() {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [paymentFilter, setPaymentFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("All");
  const [selectedOrder, setSelectedOrder] = useState(null);

  const [loading, setLoading] = useState(true);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [error, setError] = useState("");

  // ========================================
  // FETCH REAL RESTAURANT ORDERS
  // ========================================

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getRestaurantOrders();

      setOrders(data);

      setSelectedOrder((current) => {
        if (!current) return null;

        return (
          data.find((order) => order.id === current.id) || null
        );
      });
    } catch (err) {
      console.error("Fetch restaurant orders error:", err);
      setError(err.message || "Unable to load restaurant orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // ========================================
  // STATISTICS
  // ========================================

  const stats = useMemo(() => {
    const completedOrders = orders.filter(
      (order) => order.status === "Completed"
    );

    return {
      total: orders.length,
      pending: orders.filter((o) => o.status === "Pending").length,
      preparing: orders.filter((o) => o.status === "Preparing").length,
      ready: orders.filter((o) => o.status === "Ready").length,
      completed: completedOrders.length,
      cancelled: orders.filter((o) => o.status === "Cancelled").length,
      revenue: completedOrders.reduce(
        (total, order) => total + Number(order.total || 0),
        0
      ),
    };
  }, [orders]);

  // ========================================
  // SEARCH AND FILTERS
  // ========================================

  const filteredOrders = useMemo(() => {
    const now = new Date();

    return orders.filter((order) => {
      const searchValue = search.trim().toLowerCase();

      const orderId = String(order.orderId || order.id || "").toLowerCase();
      const customer = String(order.customer || "").toLowerCase();
      const phone = String(order.phone || "");

      const matchesSearch =
        !searchValue ||
        orderId.includes(searchValue) ||
        customer.includes(searchValue) ||
        phone.includes(searchValue);

      const matchesStatus =
        statusFilter === "All" || order.status === statusFilter;

      const matchesPayment =
        paymentFilter === "All" ||
        order.paymentStatus === paymentFilter;

      const orderDate = new Date(order.date);
      let matchesDate = true;

      if (dateFilter !== "All") {
        if (Number.isNaN(orderDate.getTime())) {
          matchesDate = false;
        } else if (dateFilter === "Today") {
          matchesDate =
            orderDate.toDateString() === now.toDateString();
        } else if (dateFilter === "Last 7 Days") {
          const startDate = new Date(now);
          startDate.setDate(now.getDate() - 6);
          startDate.setHours(0, 0, 0, 0);

          matchesDate = orderDate >= startDate && orderDate <= now;
        } else if (dateFilter === "This Month") {
          matchesDate =
            orderDate.getMonth() === now.getMonth() &&
            orderDate.getFullYear() === now.getFullYear();
        }
      }

      return (
        matchesSearch &&
        matchesStatus &&
        matchesPayment &&
        matchesDate
      );
    });
  }, [orders, search, statusFilter, paymentFilter, dateFilter]);

  // ========================================
  // UPDATE STATUS THROUGH BACKEND
  // ========================================

  const handleStatusChange = async (orderId, status) => {
    if (!STATUSES.includes(status) || !orderId) return;

    const currentOrder = orders.find((order) => order.id === orderId);

    if (!currentOrder || currentOrder.status === status) return;

    try {
      setUpdatingOrderId(orderId);
      setError("");

      const updatedOrder = await updateRestaurantOrderStatus(
        orderId,
        status
      );

      setOrders((previousOrders) =>
        previousOrders.map((order) =>
          order.id === orderId ? updatedOrder : order
        )
      );

      setSelectedOrder((current) =>
        current?.id === orderId ? updatedOrder : current
      );
    } catch (err) {
      console.error("Update order status error:", err);
      setError(err.message || "Unable to update order status.");
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // ========================================
  // EXPORT CSV
  // ========================================

  const handleExport = () => {
    if (filteredOrders.length === 0) {
      window.alert("No orders available to export.");
      return;
    }

    const headers = [
      "Order ID",
      "Customer",
      "Phone",
      "Table",
      "Items",
      "Amount",
      "Payment Method",
      "Payment Status",
      "Order Status",
      "Date",
    ];

    const rows = filteredOrders.map((order) => [
      order.orderId,
      order.customer,
      order.phone,
      order.table,
      order.items
        .map((item) => `${item.name} x ${item.quantity}`)
        .join("; "),
      order.total,
      order.paymentMethod,
      order.paymentStatus,
      order.status,
      formatDate(order.date),
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCSV).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "restaurant-orders.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  return (
    <div className="orders-page">
      <div className="orders-heading">
        <div>
          <div className="orders-page-label">
            SUB ADMIN / ORDER MANAGEMENT
          </div>

          <h2>Order Management</h2>

          <p>
            Monitor customer orders and manage daily restaurant operations.
          </p>
        </div>

        <div className="orders-heading-actions">
          <button
            className="orders-reset-btn"
            onClick={fetchOrders}
            disabled={loading}
          >
            <RefreshCw size={16} />
            {loading ? "Refreshing..." : "Refresh"}
          </button>

          <button
            className="orders-export-btn"
            onClick={handleExport}
            disabled={loading || filteredOrders.length === 0}
          >
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>

      {error && (
        <div className="orders-error" role="alert">
          {error}
        </div>
      )}

      <div className="order-stats-grid">
        <StatCard
          title="Total Orders"
          value={stats.total}
          icon={<ShoppingBag />}
          color="purple"
        />

        <StatCard
          title="Pending"
          value={stats.pending}
          icon={<Clock />}
          color="orange"
        />

        <StatCard
          title="Preparing"
          value={stats.preparing}
          icon={<ChefHat />}
          color="blue"
        />

        <StatCard
          title="Ready"
          value={stats.ready}
          icon={<CheckCircle />}
          color="cyan"
        />

        <StatCard
          title="Completed"
          value={stats.completed}
          icon={<CheckCircle />}
          color="green"
        />

        <StatCard
          title="Cancelled"
          value={stats.cancelled}
          icon={<XCircle />}
          color="red"
        />
      </div>

      <div className="order-revenue-card">
        <div className="order-revenue-icon">
          <IndianRupee size={22} />
        </div>

        <div>
          <span>Completed Order Revenue</span>
          <h2>{currency(stats.revenue)}</h2>
        </div>
      </div>

      <div className="orders-filter-panel">
        <div className="orders-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search order ID, customer or phone..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="All">All Order Status</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        <select
          value={paymentFilter}
          onChange={(event) => setPaymentFilter(event.target.value)}
        >
          <option value="All">All Payment Status</option>
          {PAYMENT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        <select
          value={dateFilter}
          onChange={(event) => setDateFilter(event.target.value)}
        >
          <option value="All">All Dates</option>
          <option value="Today">Today</option>
          <option value="Last 7 Days">Last 7 Days</option>
          <option value="This Month">This Month</option>
        </select>
      </div>

      <div className="orders-table-card">
        <div className="orders-table-heading">
          <div>
            <h3>Restaurant Customer Orders</h3>
            <p>{filteredOrders.length} orders found</p>
          </div>
        </div>

        <div className="orders-table-wrapper">
          <table className="orders-table">
            <thead>
              <tr>
                <th>ORDER ID</th>
                <th>CUSTOMER</th>
                <th>TABLE</th>
                <th>ITEMS</th>
                <th>AMOUNT</th>
                <th>PAYMENT</th>
                <th>ORDER STATUS</th>
                <th>DATE</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" className="orders-empty">
                    Loading restaurant orders...
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan="9" className="orders-empty">
                    {error
                      ? "Orders could not be loaded."
                      : "No orders found. Try changing your filters."}
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const itemCount = order.items.reduce(
                    (sum, item) => sum + Number(item.quantity || 0),
                    0
                  );

                  const status = STATUSES.includes(order.status)
                    ? order.status
                    : "Pending";
                  const awaitingOnlinePayment =
                    order.paymentMethod === "Online" &&
                    order.paymentStatus !== "Paid";

                  return (
                    <tr key={order.id}>
                      <td className="order-id">
                        {order.orderId}
                      </td>

                      <td>
                        <strong>{order.customer || "Guest"}</strong>
                        <small>{order.phone || "-"}</small>
                      </td>

                      <td>{order.table || "-"}</td>

                      <td>{itemCount} items</td>

                      <td className="order-amount">
                        {currency(order.total)}
                      </td>

                      <td>
                        <span
                          className={`payment-badge ${String(
                            order.paymentStatus || "Pending"
                          ).toLowerCase()}`}
                        >
                          {order.paymentStatus || "Pending"}
                        </span>
                        <small>{order.paymentMethod || "-"}</small>
                      </td>

                      <td>
                        <select
                          className={`order-status-select ${status
                            .toLowerCase()
                            .replace(/\s+/g, "-")}`}
                          value={status}
                          disabled={
                            updatingOrderId === order.id ||
                            awaitingOnlinePayment
                          }
                          title={
                            awaitingOnlinePayment
                              ? "Waiting for verified online payment."
                              : undefined
                          }
                          onChange={(event) =>
                            handleStatusChange(
                              order.id,
                              event.target.value
                            )
                          }
                        >
                          {STATUSES.map((itemStatus) => (
                            <option key={itemStatus} value={itemStatus}>
                              {itemStatus}
                            </option>
                          ))}
                        </select>

                        {updatingOrderId === order.id && (
                          <small>Saving...</small>
                        )}
                        {awaitingOnlinePayment && (
                          <small>Awaiting payment</small>
                        )}
                      </td>

                      <td className="order-date">
                        {formatDate(order.date)}
                      </td>

                      <td>
                        <button
                          className="order-view-btn"
                          title="View order details"
                          onClick={() => setSelectedOrder(order)}
                        >
                          <Eye size={17} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedOrder && (
        <OrderDetailsModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onStatusChange={handleStatusChange}
        />
      )}
    </div>
  );
}

function StatCard({ title, value, icon, color }) {
  return (
    <div className="order-stat-card">
      <div className={`order-stat-icon ${color}`}>
        {icon}
      </div>

      <div>
        <span>{title}</span>
        <h3>{value}</h3>
      </div>
    </div>
  );
}
