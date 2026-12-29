
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Search,
  RefreshCw,
  ChefHat,
  Clock,
  CheckCircle2,
  ShoppingBag,
  Monitor,
  XCircle,
  AlertCircle,
} from "lucide-react";

import {
  getRestaurantOrders,
  updateRestaurantOrderStatus,
} from "../../../services/orderService";

import KitchenOrderCard from "../../../components/kitchen/KitchenOrderCard";

import "../../../styles/KitchenDisplay.css";

// ==========================================
// CONSTANTS
// ==========================================

const STATUSES = [
  "All",
  "Pending",
  "Preparing",
  "Ready",
  "Completed",
  "Cancelled",
];

const VALID_UPDATE_STATUSES = [
  "Pending",
  "Preparing",
  "Ready",
  "Completed",
  "Cancelled",
];

// ==========================================
// SUB ADMIN KITCHEN DISPLAY
// ==========================================

export default function SubAdminKitchenDisplay() {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  // ========================================
  // LOAD RESTAURANT ORDERS FROM MONGODB
  // ========================================

  const loadOrders = useCallback(async (silent = false) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      setError("");

      const response = await getRestaurantOrders();

      const restaurantOrders = Array.isArray(response)
        ? response
        : Array.isArray(response?.orders)
          ? response.orders
          : [];

      setOrders(
        restaurantOrders.filter(
          (order) =>
            order.paymentMethod !== "Online" ||
            order.paymentStatus === "Paid"
        )
      );
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Kitchen orders loading error:", err);

      setError(
        err.message ||
          "Unable to load kitchen orders. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // ========================================
  // INITIAL LOAD AND AUTO REFRESH
  // ========================================

  useEffect(() => {
    loadOrders();

    const interval = window.setInterval(() => {
      loadOrders(true);
    }, 10000);

    const handleOrdersUpdated = () => {
      loadOrders(true);
    };

    window.addEventListener(
      "ordersUpdated",
      handleOrdersUpdated
    );

    window.addEventListener(
      "storage",
      handleOrdersUpdated
    );

    return () => {
      window.clearInterval(interval);

      window.removeEventListener(
        "ordersUpdated",
        handleOrdersUpdated
      );

      window.removeEventListener(
        "storage",
        handleOrdersUpdated
      );
    };
  }, [loadOrders]);

  // ========================================
  // SEARCH AND STATUS FILTERING
  // ========================================

  const filteredOrders = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return orders.filter((order) => {
      const orderId = String(
        order.orderId || order.id || order._id || ""
      ).toLowerCase();

      const customer = String(
        order.customerName ||
          order.customer?.name ||
          order.customer ||
          ""
      ).toLowerCase();

      const table = String(
        order.tableNumber || order.table || ""
      ).toLowerCase();

      const restaurant = String(
        order.restaurantName ||
          order.restaurant?.name ||
          ""
      ).toLowerCase();

      const matchesSearch =
        !searchValue ||
        orderId.includes(searchValue) ||
        customer.includes(searchValue) ||
        table.includes(searchValue) ||
        restaurant.includes(searchValue);

      const matchesStatus =
        statusFilter === "All" ||
        order.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, search, statusFilter]);

  // ========================================
  // STATISTICS
  // ========================================

  const stats = useMemo(() => {
    return {
      total: orders.filter(
        (order) => order.status !== "Cancelled"
      ).length,

      pending: orders.filter(
        (order) => order.status === "Pending"
      ).length,

      preparing: orders.filter(
        (order) => order.status === "Preparing"
      ).length,

      ready: orders.filter(
        (order) => order.status === "Ready"
      ).length,

      completed: orders.filter(
        (order) => order.status === "Completed"
      ).length,

      cancelled: orders.filter(
        (order) => order.status === "Cancelled"
      ).length,
    };
  }, [orders]);

  // ========================================
  // STATUS TAB COUNTS
  // ========================================

  const statusCounts = useMemo(() => {
    return {
      All: orders.length,
      Pending: stats.pending,
      Preparing: stats.preparing,
      Ready: stats.ready,
      Completed: stats.completed,
      Cancelled: stats.cancelled,
    };
  }, [orders, stats]);

  // ========================================
  // UPDATE ORDER STATUS IN MONGODB
  // ========================================

  const handleStatusChange = async (orderId, newStatus) => {
    if (
      !orderId ||
      !VALID_UPDATE_STATUSES.includes(newStatus) ||
      updatingOrderId
    ) {
      return;
    }

    try {
      setUpdatingOrderId(orderId);
      setError("");

      await updateRestaurantOrderStatus(
        orderId,
        newStatus
      );

      // Reload the latest saved order from MongoDB.
      await loadOrders(true);
    } catch (err) {
      console.error("Kitchen status update error:", err);

      setError(
        err.message ||
          "Unable to update order status. Please try again."
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // ========================================
  // CLEAR FILTERS
  // ========================================

  const handleClearFilters = () => {
    setSearch("");
    setStatusFilter("All");
  };

  // ========================================
  // MANUAL REFRESH
  // ========================================

  const handleRefresh = () => {
    loadOrders(true);
  };

  // ========================================
  // LAST UPDATED
  // ========================================

  const updatedTime = lastUpdated
    ? lastUpdated.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "--";

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="kitchen-page">

      {/* PAGE HEADER */}

      <div className="kitchen-page-header">

        <div className="kitchen-page-title">

          <span className="kitchen-title-icon">
            <ChefHat size={25} />
          </span>

          <div>
            <div className="orders-page-label">
              SUB ADMIN / KITCHEN MANAGEMENT
            </div>

            <h1>Kitchen Display System</h1>

            <p>
              Monitor incoming customer orders and manage
              daily kitchen operations.
            </p>
          </div>

        </div>

        <div className="kitchen-header-actions">

          <span className="kitchen-live-indicator">
            <span />
            Live Orders
          </span>

          <button
            type="button"
            className="kitchen-refresh-btn"
            onClick={handleRefresh}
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

      {/* LAST UPDATED */}

      <div className="kitchen-last-updated">
        Last synced: {updatedTime}
        <span> · Auto-refresh every 10 seconds</span>
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="kitchen-error-message">
          <AlertCircle size={18} />

          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Close error"
          >
            ×
          </button>
        </div>
      )}

      {/* STATISTICS */}

      <div className="kitchen-stats-grid">

        <KitchenStat
          title="Total Orders"
          value={stats.total}
          icon={ShoppingBag}
          color="blue"
        />

        <KitchenStat
          title="Pending Orders"
          value={stats.pending}
          icon={Clock}
          color="orange"
        />

        <KitchenStat
          title="Preparing"
          value={stats.preparing}
          icon={ChefHat}
          color="purple"
        />

        <KitchenStat
          title="Ready"
          value={stats.ready}
          icon={CheckCircle2}
          color="green"
        />

        <KitchenStat
          title="Completed"
          value={stats.completed}
          icon={Monitor}
          color="gray"
        />

      </div>

      {/* FILTER PANEL */}

      <div className="kitchen-filter-panel">

        <div className="kitchen-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search order, customer or table..."
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />
        </div>

        <button
          type="button"
          className="kitchen-reset-btn"
          onClick={handleClearFilters}
        >
          Clear Filters
        </button>

      </div>

      {/* STATUS TABS */}

      <div className="kitchen-status-tabs">

        {STATUSES.map((status) => (
          <button
            type="button"
            key={status}
            className={
              statusFilter === status
                ? "kitchen-tab active"
                : "kitchen-tab"
            }
            onClick={() => setStatusFilter(status)}
          >
            {status}

            <span>
              {statusCounts[status]}
            </span>
          </button>
        ))}

      </div>

      {/* ORDERS HEADING */}

      <div className="kitchen-orders-heading">

        <div>
          <h2>Kitchen Orders</h2>

          <p>
            {filteredOrders.length} orders found
          </p>
        </div>

      </div>

      {/* ORDERS GRID */}

      <div className="kitchen-orders-grid">

        {loading ? (

          <div className="kitchen-empty-state">
            <RefreshCw size={35} />

            <h3>Loading Kitchen Orders</h3>

            <p>
              Fetching the latest orders from your restaurant.
            </p>
          </div>

        ) : filteredOrders.length > 0 ? (

          filteredOrders.map((order, index) => {
            const mongoOrderId = order.id || order._id;

            return (
              <KitchenOrderCard
                key={
                  mongoOrderId ||
                  order.orderId ||
                  `order-${index}`
                }
                order={order}
                onStatusChange={handleStatusChange}
                updating={
                  updatingOrderId === mongoOrderId
                }
              />
            );
          })

        ) : (

          <div className="kitchen-empty-state">

            {statusFilter === "Cancelled" ? (
              <XCircle size={42} />
            ) : (
              <ChefHat size={42} />
            )}

            <h3>No Orders Found</h3>

            <p>
              {orders.length === 0
                ? "No customer orders are available for your restaurant yet."
                : "There are no orders matching your selected filters."}
            </p>

          </div>

        )}

      </div>

    </div>
  );
}

// ==========================================
// STATISTICS CARD
// ==========================================

function KitchenStat({
  title,
  value,
  icon: Icon,
  color,
}) {
  return (
    <div className="kitchen-stat-card">

      <div className={`kitchen-stat-icon ${color}`}>
        <Icon size={21} />
      </div>

      <div>
        <p>{title}</p>
        <h3>{value}</h3>
      </div>

    </div>
  );
}
