
import { useCallback, useEffect, useMemo, useState } from "react";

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
  getAllRestaurantOrders,
  updateAllRestaurantOrderStatus,
} from "../../../services/orderService";

import KitchenOrderCard from "../../../components/kitchen/KitchenOrderCard";

import "../../../styles/KitchenDisplay.css";

const statuses = [
  "All",
  "Pending",
  "Preparing",
  "Ready",
  "Completed",
  "Cancelled",
];

export default function KitchenDisplay() {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");

  const [restaurantFilter, setRestaurantFilter] = useState("All");
  const [branchFilter, setBranchFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  // ==========================================
  // LOAD ALL RESTAURANT ORDERS
  // ==========================================

  const loadOrders = useCallback(async (silent = false) => {
    try {
      if (!silent) {
        setRefreshing(true);
      }

      setError("");

      const allOrders = await getAllRestaurantOrders();

      setOrders(
        (Array.isArray(allOrders) ? allOrders : []).filter(
          (order) =>
            order.paymentMethod !== "Online" ||
            order.paymentStatus === "Paid"
        )
      );
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Super Admin Kitchen Orders Error:", err);

      setError(
        err.message || "Unable to load kitchen orders."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // ==========================================
  // INITIAL LOAD AND AUTO REFRESH
  // ==========================================

  useEffect(() => {
    loadOrders();

    const interval = setInterval(() => {
      loadOrders(true);
    }, 10000);

    return () => clearInterval(interval);
  }, [loadOrders]);

  // ==========================================
  // RESTAURANT LIST
  // ==========================================

  const restaurants = useMemo(() => {
    return [
      ...new Set(
        orders
          .map((order) => order.restaurantName)
          .filter(
            (name) => name && name !== "Restaurant"
          )
      ),
    ].sort((a, b) => a.localeCompare(b));
  }, [orders]);

  // ==========================================
  // BRANCH LIST
  // ==========================================

  const branches = useMemo(() => {
    return [
      ...new Set(
        orders
          .filter(
            (order) =>
              restaurantFilter === "All" ||
              order.restaurantName === restaurantFilter
          )
          .map((order) => order.branchName)
          .filter(
            (branch) => branch && branch !== "-"
          )
      ),
    ].sort((a, b) => a.localeCompare(b));
  }, [orders, restaurantFilter]);

  // ==========================================
  // FILTER ORDERS
  // ==========================================

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const searchValue = search.trim().toLowerCase();

      const matchesSearch =
        String(order.orderId || "")
          .toLowerCase()
          .includes(searchValue) ||
        String(order.customerName || "")
          .toLowerCase()
          .includes(searchValue) ||
        String(order.tableNumber || "")
          .toLowerCase()
          .includes(searchValue) ||
        String(order.restaurantName || "")
          .toLowerCase()
          .includes(searchValue) ||
        String(order.branchName || "")
          .toLowerCase()
          .includes(searchValue);

      const matchesRestaurant =
        restaurantFilter === "All" ||
        order.restaurantName === restaurantFilter;

      const matchesBranch =
        branchFilter === "All" ||
        order.branchName === branchFilter;

      const matchesStatus =
        statusFilter === "All" ||
        order.status === statusFilter;

      return (
        matchesSearch &&
        matchesRestaurant &&
        matchesBranch &&
        matchesStatus
      );
    });
  }, [
    orders,
    search,
    restaurantFilter,
    branchFilter,
    statusFilter,
  ]);

  // ==========================================
  // STATISTICS
  // ==========================================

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

  // ==========================================
  // STATUS TAB COUNTS
  // ==========================================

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

  // ==========================================
  // UPDATE ORDER STATUS - SUPER ADMIN
  // ==========================================

  const handleStatusChange = async (orderId, newStatus) => {
    if (!orderId || updatingOrderId) return;

    try {
      setUpdatingOrderId(orderId);
      setError("");

      const updatedOrder =
        await updateAllRestaurantOrderStatus(
          orderId,
          newStatus
        );

      // Update the selected order immediately.
      setOrders((previousOrders) =>
        previousOrders.map((order) =>
          order.id === orderId
            ? {
                ...order,
                ...updatedOrder,
              }
            : order
        )
      );

      // Fetch fresh data from MongoDB.
      await loadOrders(true);
    } catch (err) {
      console.error("Super Admin Status Update Error:", err);

      setError(
        err.message || "Unable to update order status."
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // ==========================================
  // RESTAURANT FILTER
  // ==========================================

  const handleRestaurantChange = (value) => {
    setRestaurantFilter(value);
    setBranchFilter("All");
  };

  // ==========================================
  // CLEAR FILTERS
  // ==========================================

  const handleClearFilters = () => {
    setSearch("");
    setRestaurantFilter("All");
    setBranchFilter("All");
    setStatusFilter("All");
  };

  // ==========================================
  // MANUAL REFRESH
  // ==========================================

  const handleRefresh = () => {
    loadOrders();
  };

  // ==========================================
  // LAST UPDATED
  // ==========================================

  const formattedLastUpdated = lastUpdated
    ? lastUpdated.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "Waiting for sync";

  return (
    <div className="kitchen-page">

      {/* PAGE HEADER */}

      <div className="kitchen-page-header">
        <div className="kitchen-page-title">

          <span className="kitchen-title-icon">
            <ChefHat size={25} />
          </span>

          <div>
            <h1>Kitchen Display System</h1>

            <p>
              Monitor and manage kitchen orders across all restaurants.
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

      <p className="kitchen-last-updated">
        Last synced: {formattedLastUpdated}
      </p>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="kitchen-error-message">
          <AlertCircle size={18} />

          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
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
            placeholder="Search order, customer, table or restaurant..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={restaurantFilter}
          onChange={(e) =>
            handleRestaurantChange(e.target.value)
          }
        >
          <option value="All">All Restaurants</option>

          {restaurants.map((restaurant) => (
            <option key={restaurant} value={restaurant}>
              {restaurant}
            </option>
          ))}
        </select>

        <select
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
        >
          <option value="All">All Branches</option>

          {branches.map((branch) => (
            <option key={branch} value={branch}>
              {branch}
            </option>
          ))}
        </select>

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

        {statuses.map((status) => (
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

            <span>{statusCounts[status]}</span>
          </button>
        ))}

      </div>

      {/* ORDERS HEADING */}

      <div className="kitchen-orders-heading">
        <div>
          <h2>Kitchen Orders</h2>

          <p>
            {filteredOrders.length} orders found
            {" "}across {restaurants.length} restaurants
          </p>
        </div>
      </div>

      {/* ORDERS GRID */}

      <div className="kitchen-orders-grid">

        {loading ? (

          <div className="kitchen-empty-state">
            <RefreshCw
              size={38}
              className="kitchen-spinning"
            />

            <h3>Loading Kitchen Orders</h3>

            <p>Fetching orders from all restaurants...</p>
          </div>

        ) : filteredOrders.length > 0 ? (

          filteredOrders.map((order) => (
            <KitchenOrderCard
              key={order.id || order.orderId}
              order={order}
              onStatusChange={handleStatusChange}
              updating={updatingOrderId === order.id}
            />
          ))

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
                ? "No orders have been placed yet."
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

function KitchenStat({ title, value, icon: Icon, color }) {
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
