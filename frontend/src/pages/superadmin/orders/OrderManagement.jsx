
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
  AlertCircle,
} from "lucide-react";

import {
  getAllRestaurantOrders,
  updateAllRestaurantOrderStatus,
} from "../../../services/orderService";

import OrderDetailsModal from "./OrderDetails";

import "../../../styles/OrderManagement.css";

const STATUSES = [
  "Pending",
  "Preparing",
  "Ready",
  "Completed",
  "Cancelled",
];

const currency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));

const formatDate = (date) => {
  if (!date) return "-";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "-";

  return parsedDate.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

export default function OrderManagement() {
  const [orders, setOrders] = useState([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [paymentFilter, setPaymentFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("All");

  const [selectedOrder, setSelectedOrder] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  // ==========================================
  // LOAD ORDERS FROM MONGODB
  // ==========================================

  const loadOrders = useCallback(async (silent = false) => {
    try {
      if (!silent) {
        setRefreshing(true);
      }

      setError("");

      const data = await getAllRestaurantOrders();

      const safeOrders = Array.isArray(data) ? data : [];

      setOrders(safeOrders);
      setLastUpdated(new Date());

      setSelectedOrder((previous) => {
        if (!previous) return null;

        return (
          safeOrders.find(
            (order) => order.id === previous.id
          ) || null
        );
      });
    } catch (err) {
      console.error("Super Admin Orders Error:", err);

      setError(
        err.message || "Unable to load orders from the server."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial load and automatic refresh

  useEffect(() => {
    loadOrders();

    const interval = setInterval(() => {
      loadOrders(true);
    }, 10000);

    return () => clearInterval(interval);
  }, [loadOrders]);

  // ==========================================
  // STATISTICS
  // ==========================================

  const stats = useMemo(() => {
    const completed = orders.filter(
      (order) => order.status === "Completed"
    );

    return {
      total: orders.length,

      pending: orders.filter(
        (order) => order.status === "Pending"
      ).length,

      preparing: orders.filter(
        (order) => order.status === "Preparing"
      ).length,

      ready: orders.filter(
        (order) => order.status === "Ready"
      ).length,

      completed: completed.length,

      cancelled: orders.filter(
        (order) => order.status === "Cancelled"
      ).length,

      revenue: completed.reduce(
        (sum, order) => sum + Number(order.total || 0),
        0
      ),
    };
  }, [orders]);

  // ==========================================
  // FILTER ORDERS
  // ==========================================

  const filteredOrders = useMemo(() => {
    const today = new Date();

    return orders.filter((order) => {
      const searchValue = search.trim().toLowerCase();

      const orderId = String(
        order.orderId || order.id || ""
      ).toLowerCase();

      const customer = String(
        order.customer || order.customerName || ""
      ).toLowerCase();

      const phone = String(order.phone || "");

      const restaurant = String(
        order.restaurantName || ""
      ).toLowerCase();

      const matchesSearch =
        orderId.includes(searchValue) ||
        customer.includes(searchValue) ||
        phone.includes(searchValue) ||
        restaurant.includes(searchValue);

      const matchesStatus =
        statusFilter === "All" ||
        order.status === statusFilter;

      const matchesPayment =
        paymentFilter === "All" ||
        order.paymentStatus === paymentFilter;

      const orderDate = new Date(
        order.date || order.createdAt
      );

      let matchesDate = true;

      if (dateFilter !== "All") {
        if (Number.isNaN(orderDate.getTime())) {
          matchesDate = false;
        } else if (dateFilter === "Today") {
          matchesDate =
            orderDate.toDateString() === today.toDateString();
        } else if (dateFilter === "Last 7 Days") {
          const lastSevenDays = new Date();
          lastSevenDays.setDate(today.getDate() - 7);

          matchesDate =
            orderDate >= lastSevenDays &&
            orderDate <= today;
        } else if (dateFilter === "This Month") {
          matchesDate =
            orderDate.getMonth() === today.getMonth() &&
            orderDate.getFullYear() === today.getFullYear();
        }
      }

      return (
        matchesSearch &&
        matchesStatus &&
        matchesPayment &&
        matchesDate
      );
    });
  }, [
    orders,
    search,
    statusFilter,
    paymentFilter,
    dateFilter,
  ]);

  // ==========================================
  // UPDATE ORDER STATUS IN MONGODB
  // ==========================================

  const handleStatusChange = async (orderId, status) => {
    if (!orderId || updatingOrderId) return;

    try {
      setUpdatingOrderId(orderId);
      setError("");

      const updatedOrder = await updateAllRestaurantOrderStatus(
        orderId,
        status
      );

      setOrders((previous) =>
        previous.map((order) =>
          order.id === orderId
            ? {
                ...order,
                ...updatedOrder,
                status: updatedOrder.status || status,
              }
            : order
        )
      );

      setSelectedOrder((previous) =>
        previous?.id === orderId
          ? {
              ...previous,
              ...updatedOrder,
              status: updatedOrder.status || status,
            }
          : previous
      );

    } catch (err) {
      console.error("Order Status Update Error:", err);

      setError(
        err.message || "Failed to update order status."
      );

      // Reload the latest server data
      await loadOrders(true);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // ==========================================
  // PAYMENT STATUS
  // ==========================================

  // Payment updates are not connected to a backend
  // endpoint yet. Do not save demo/local changes.

  const handlePaymentChange = () => {
    setError(
      "Payment status updates are not connected to the backend yet."
    );
  };

  // ==========================================
  // EXPORT CSV
  // ==========================================

  const handleExport = () => {
    const headers = [
      "Order ID",
      "Restaurant",
      "Branch",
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
      order.orderId || order.id,
      order.restaurantName,
      order.branchName,
      order.customer || order.customerName,
      order.phone,
      order.table || order.tableNumber,
      (order.items || [])
        .map(
          (item) =>
            `${item.name || "Item"} x ${Number(item.quantity) || 0}`
        )
        .join("; "),
      order.total,
      order.paymentMethod,
      order.paymentStatus,
      order.status,
      formatDate(order.date || order.createdAt),
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) =>
            `"${String(value ?? "").replace(/"/g, '""')}"`
          )
          .join(",")
      )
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

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="orders-page">

      {/* PAGE HEADING */}

      <div className="orders-heading">
        <div>
          <h2>Order Management</h2>
          <p>
            Monitor and manage orders across all restaurants.
          </p>

          {lastUpdated && (
            <small className="orders-last-updated">
              Last synced: {lastUpdated.toLocaleTimeString("en-IN")}
            </small>
          )}
        </div>

        <div className="orders-heading-actions">
          <button
            className="orders-export-btn"
            onClick={handleExport}
            disabled={loading || filteredOrders.length === 0}
          >
            <Download size={16} />
            Export CSV
          </button>

          <button
            className="orders-export-btn"
            onClick={() => loadOrders()}
            disabled={refreshing}
          >
            <RefreshCw
              size={16}
              className={refreshing ? "kitchen-spinning" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="kitchen-error-message">
          <AlertCircle size={18} />
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
          >
            ×
          </button>
        </div>
      )}

      {/* STATISTICS */}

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

      {/* REVENUE */}

      <div className="order-revenue-card">
        <div className="order-revenue-icon">
          <IndianRupee size={22} />
        </div>

        <div>
          <span>Completed Order Revenue</span>
          <h2>{currency(stats.revenue)}</h2>
        </div>
      </div>

      {/* FILTERS */}

      <div className="orders-filter-panel">
        <div className="orders-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search order, customer, phone or restaurant..."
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
          <option value="Paid">Paid</option>
          <option value="Pending">Pending</option>
          <option value="Refunded">Refunded</option>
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

      {/* ORDERS TABLE */}

      <div className="orders-table-card">
        <div className="orders-table-heading">
          <div>
            <h3>All Restaurant Orders</h3>
            <p>{filteredOrders.length} orders found</p>
          </div>
        </div>

        <div className="orders-table-wrapper">
          <table className="orders-table">
            <thead>
              <tr>
                <th>ORDER ID</th>
                <th>RESTAURANT</th>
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
                  <td colSpan="10" className="orders-empty">
                    Loading orders from database...
                  </td>
                </tr>
              ) : (
                <>
                  {filteredOrders.map((order) => {
                    const items = Array.isArray(order.items)
                      ? order.items
                      : [];

                    const itemCount = items.reduce(
                      (sum, item) =>
                        sum + (Number(item.quantity) || 0),
                      0
                    );

                    const status = String(
                      order.status || "Pending"
                    );
                    const awaitingOnlinePayment =
                      order.paymentMethod === "Online" &&
                      order.paymentStatus !== "Paid";

                    return (
                      <tr key={order.id}>
                        <td className="order-id">
                          {order.orderId || order.id || "-"}
                        </td>

                        <td>
                          <strong>
                            {order.restaurantName || "Restaurant"}
                          </strong>

                          <small>
                            {order.branchName || "Main Branch"}
                          </small>
                        </td>

                        <td>
                          <strong>
                            {order.customer || order.customerName || "Guest"}
                          </strong>

                          <small>{order.phone || "-"}</small>
                        </td>

                        <td>
                          {order.table || order.tableNumber || "-"}
                        </td>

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

                          <small>
                            {order.paymentMethod || "-"}
                          </small>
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
                              <option
                                key={itemStatus}
                                value={itemStatus}
                              >
                                {itemStatus}
                              </option>
                            ))}
                          </select>

                          {updatingOrderId === order.id && (
                            <small>Updating...</small>
                          )}
                          {awaitingOnlinePayment && (
                            <small>Awaiting payment</small>
                          )}
                        </td>

                        <td className="order-date">
                          {formatDate(order.date || order.createdAt)}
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
                  })}

                  {filteredOrders.length === 0 && (
                    <tr>
                      <td colSpan="10" className="orders-empty">
                        No orders found. Try changing your filters.
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ORDER DETAILS MODAL */}

      {selectedOrder && (
        <OrderDetailsModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onStatusChange={handleStatusChange}
          onPaymentChange={handlePaymentChange}
        />
      )}

    </div>
  );
}

// ==========================================
// STATISTICS CARD
// ==========================================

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
