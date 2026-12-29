
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShoppingBag,
  Utensils,
  XCircle,
  ChefHat,
} from "lucide-react";

const configuredApiUrl = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const API_BASE_URL = configuredApiUrl.endsWith("/api")
  ? configuredApiUrl
  : `${configuredApiUrl}/api`;

const money = new Intl.NumberFormat("en-IN");

function formatCurrency(value) {
  return `₹${money.format(Number(value) || 0)}`;
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusClass(status) {
  return String(status || "pending")
    .toLowerCase()
    .replace(/\s+/g, "-");
}

function getOrderItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return "No items";
  }

  return items.map((item) => {
    const name = item.name || item.menuItem?.name || "Menu item";
    const quantity = Number(item.quantity) || 1;

    return `${name} × ${quantity}`;
  }).join(", ");
}

function DashboardStat({ title, value, icon, description, color }) {
  const Icon = icon;

  return (
    <article className="subadmin-kpi-card">
      <div className="subadmin-kpi-head">
        <span>{title}</span>
        <Icon size={18} />
      </div>

      <strong>{value}</strong>

      <div className="subadmin-kpi-foot">
        <span className={`subadmin-stat-description ${color || ""}`}>
          {description}
        </span>
      </div>
    </article>
  );
}

function StatusCard({ title, count, icon, className }) {
  const Icon = icon;

  return (
    <article className={`subadmin-status-card ${className || ""}`}>
      <div className="subadmin-status-icon">
        <Icon size={19} />
      </div>

      <div>
        <span>{title}</span>
        <strong>{count ?? 0}</strong>
      </div>
    </article>
  );
}

export default function SubAdminDashboard() {
  const { searchQuery = "" } = useOutletContext() || {};
  const { token, logout } = useAuth();

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async (isRefresh = false) => {
    if (!token) {
      setError("Authentication token not found. Please log in again.");
      setLoading(false);
      setRefreshing(false);
      return;
    }

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/sub-admin-dashboard/summary`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const result = await response.json();

      if (response.status === 401) {
        throw new Error(
          result.message || "Invalid or expired token. Please log in again."
        );
      }

      if (response.status === 403) {
        throw new Error(
          result.message || "You do not have Sub Admin access."
        );
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to fetch dashboard information."
        );
      }

      setDashboard(result);
    } catch (err) {
      console.error("Sub Admin Dashboard Error:", err);
      setError(err.message || "Something went wrong while loading dashboard.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const summary = dashboard?.summary || {};
  const orderStats = summary.orders || {};
  const menuStats = summary.menu || {};

  const recentOrders = useMemo(() => {
    const orders = dashboard?.recentOrders || [];
    const query = String(searchQuery || "").trim().toLowerCase();

    if (!query) return orders;

    return orders.filter((order) => {
      const searchableValues = [
        order.orderId,
        order.customerName,
        order.phone,
        order.tableNumber,
        order.status,
        order.paymentMethod,
        getOrderItems(order.items),
      ];

      return searchableValues.some((value) =>
        String(value || "").toLowerCase().includes(query)
      );
    });
  }, [dashboard, searchQuery]);

  if (loading) {
    return (
      <div className="subadmin-dashboard">
        <div className="subadmin-panel dashboard-loading">
          <RefreshCw size={24} className="dashboard-loading-icon" />
          <h2>Loading Dashboard</h2>
          <p>Fetching your restaurant information...</p>
        </div>
      </div>
    );
  }

  if (error && !dashboard) {
    return (
      <div className="subadmin-dashboard">
        <div className="subadmin-panel dashboard-error">
          <XCircle size={28} />
          <h2>Unable to Load Dashboard</h2>
          <p>{error}</p>

          {error.toLowerCase().includes("token") && (
            <button
              type="button"
              className="dashboard-create-order"
              onClick={logout}
            >
              Log In Again
            </button>
          )}

          <button
            type="button"
            className="dashboard-create-order"
            onClick={() => fetchDashboard()}
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="subadmin-dashboard">
      <div className="subadmin-dashboard-header">
        <div>
          <h2>Restaurant Overview</h2>
          <p>Live restaurant activity and order information.</p>
        </div>

        <button
          type="button"
          className="dashboard-secondary-button"
          onClick={() => fetchDashboard(true)}
          disabled={refreshing}
        >
          <RefreshCw
            size={16}
            className={refreshing ? "dashboard-spinning" : ""}
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div className="dashboard-inline-error" role="alert">
          {error}
        </div>
      )}

      <section className="subadmin-kpi-grid" aria-label="Restaurant statistics">
        <DashboardStat
          title="Total Orders"
          value={orderStats.total ?? 0}
          icon={ShoppingBag}
          description="All restaurant orders"
        />

        <DashboardStat
          title="Pending Orders"
          value={orderStats.pending ?? 0}
          icon={Clock}
          description="Waiting for preparation"
          color="is-pending"
        />

        <DashboardStat
          title="Preparing Orders"
          value={orderStats.preparing ?? 0}
          icon={ChefHat}
          description="Currently being prepared"
          color="is-preparing"
        />

        <DashboardStat
          title="Ready Orders"
          value={orderStats.ready ?? 0}
          icon={CheckCircle2}
          description="Ready to serve"
          color="is-ready"
        />
      </section>

      <section className="subadmin-panel subadmin-order-overview">
        <div className="subadmin-panel-heading">
          <div>
            <h2>Order Status Overview</h2>
            <p>Current order distribution</p>
          </div>

          <Link to="/subadmin/orders" className="subadmin-orders-link">
            Manage Orders
            <ArrowUpRight size={14} />
          </Link>
        </div>

        <div className="subadmin-status-grid">
          <StatusCard title="Pending" count={orderStats.pending} icon={Clock} className="is-pending" />
          <StatusCard title="Preparing" count={orderStats.preparing} icon={ChefHat} className="is-preparing" />
          <StatusCard title="Ready" count={orderStats.ready} icon={CheckCircle2} className="is-ready" />
          <StatusCard title="Completed" count={orderStats.completed} icon={CheckCircle2} className="is-completed" />
          <StatusCard title="Cancelled" count={orderStats.cancelled} icon={XCircle} className="is-cancelled" />
        </div>
      </section>

      <section className="subadmin-panel subadmin-menu-overview">
        <div className="subadmin-panel-heading">
          <div>
            <h2>Menu Overview</h2>
            <p>Current menu availability</p>
          </div>

          <Link to="/subadmin/menu-items" className="subadmin-orders-link">
            Manage Menu
            <ArrowUpRight size={14} />
          </Link>
        </div>

        <div className="subadmin-menu-stats">
          <div className="subadmin-menu-stat">
            <Utensils size={20} />
            <div>
              <span>Total Menu Items</span>
              <strong>{menuStats.total ?? 0}</strong>
            </div>
          </div>

          <div className="subadmin-menu-stat is-available">
            <CheckCircle2 size={20} />
            <div>
              <span>Available Items</span>
              <strong>{menuStats.available ?? 0}</strong>
            </div>
          </div>

          <div className="subadmin-menu-stat is-unavailable">
            <XCircle size={20} />
            <div>
              <span>Unavailable Items</span>
              <strong>{menuStats.unavailable ?? 0}</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="subadmin-panel subadmin-orders-panel">
        <div className="subadmin-panel-heading">
          <div>
            <h2>Recent Orders</h2>
            <p>Latest five customer orders</p>
          </div>

          <Link to="/subadmin/orders" className="subadmin-orders-link">
            View All
            <ArrowUpRight size={14} />
          </Link>
        </div>

        <div className="subadmin-orders-table-wrap">
          <table className="subadmin-orders-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Table</th>
                <th>Items</th>
                <th>Time</th>
                <th>Status</th>
                <th>Total</th>
              </tr>
            </thead>

            <tbody>
              {recentOrders.map((order) => (
                <tr key={order._id || order.orderId}>
                  <td><strong>{order.orderId || order._id}</strong></td>
                  <td>{order.customerName || "Customer"}</td>
                  <td>{order.tableNumber ? `T${order.tableNumber}` : "—"}</td>
                  <td
                    className="subadmin-order-items-cell"
                    title={getOrderItems(order.items)}
                  >
                    {getOrderItems(order.items)}
                  </td>
                  <td>{formatDate(order.createdAt)}</td>
                  <td>
                    <span className={`subadmin-order-status is-${getStatusClass(order.status)}`}>
                      {order.status || "Pending"}
                    </span>
                  </td>
                  <td><strong>{formatCurrency(order.total)}</strong></td>
                </tr>
              ))}

              {recentOrders.length === 0 && (
                <tr>
                  <td className="subadmin-empty-orders" colSpan={7}>
                    {searchQuery
                      ? "No orders match your search."
                      : "No recent orders found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="subadmin-dashboard-footer">
        <span>
          <CheckCircle2 size={13} />
          Live restaurant data
        </span>

        <span>
          {dashboard?.recentOrders?.length || 0} recent orders loaded
        </span>
      </footer>
    </div>
  );
}
