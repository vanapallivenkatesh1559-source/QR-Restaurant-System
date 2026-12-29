import { useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
  BarChart3,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  MoreHorizontal,
  PackageCheck,
  ShoppingBag,
  Trophy,
  TrendingUp,
  Utensils,
  X,
  XCircle,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAuth } from "../../context/AuthContext";
import { resolveMenuImageUrl } from "../../services/foodMenuService";

const configuredApiUrl = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const API_BASE_URL = configuredApiUrl.endsWith("/api")
  ? configuredApiUrl
  : `${configuredApiUrl}/api`;

const orderFilters = [
  "All",
  "Pending",
  "Preparing",
  "Ready",
  "Completed",
  "Cancelled",
];

const currency = new Intl.NumberFormat("en-IN");

function formatCurrency(value) {
  return `₹${currency.format(Number(value) || 0)}`;
}

function formatChartLabel(value) {
  const label = String(value ?? "");
  const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(label);
  if (day) {
    return new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3]))
      .toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  const month = /^(\d{4})-(\d{2})$/.exec(label);
  if (month) {
    return new Date(Number(month[1]), Number(month[2]) - 1, 1)
      .toLocaleDateString("en-US", { month: "short" });
  }

  return label;
}

function MetricCard({ metric }) {
  const Icon = metric.icon;
  const isPrimary = metric.variant === "primary";

  return (
    <article className={`metric-card metric-card--${metric.color}${isPrimary ? " is-primary" : " is-status"}`}>
      <div className="metric-card-top">
        <span className="metric-icon">
          <Icon size={18} strokeWidth={1.8} />
        </span>

        {isPrimary && (
          <div className="metric-primary-copy">
            <p className="metric-label">{metric.label}</p>
            <strong className="metric-primary-value">{metric.value}</strong>
            <span className="metric-primary-caption">{metric.caption}</span>
          </div>
        )}

        <span className="metric-more" aria-hidden="true">
          <MoreHorizontal size={18} />
        </span>
      </div>

      {!isPrimary && (
        <>
          <p className="metric-label">{metric.label}</p>
          <div className="metric-value-row">
            <strong>{metric.value}</strong>
          </div>
          <div className="metric-foot">
            <span>{metric.caption}</span>
          </div>
        </>
      )}
    </article>
  );
}

function TopSellingItem({ item }) {
  const [imageFailed, setImageFailed] = useState(false);
  const imageUrl = resolveMenuImageUrl(item.image);

  return (
    <article className="dashboard-top-item">
      {imageUrl && !imageFailed ? (
        <img
          className="dashboard-top-item-image"
          src={imageUrl}
          alt=""
          loading="lazy"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <span className="dashboard-top-item-placeholder" aria-hidden="true">
          <Utensils size={18} />
        </span>
      )}

      <div className="dashboard-top-item-content">
        <div className="dashboard-top-item-heading">
          <strong title={item.name}>{item.name}</strong>
          <span>{item.isCatalogFallback ? "0 sold" : `${item.share}%`}</span>
        </div>
        <div className="dashboard-top-item-track" aria-hidden="true">
          <span
            style={{
              width: `${item.isCatalogFallback ? 0 : item.share}%`,
              backgroundColor: item.color,
            }}
          />
        </div>
      </div>
    </article>
  );
}

function RevenueTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="chart-tooltip">
      <span>{label}</span>
      <strong>{formatCurrency(payload[0].value)}</strong>
    </div>
  );
}

function RevenueEmptyState() {
  return (
    <div
      className="dashboard-revenue-empty"
      role="status"
      aria-label="No paid revenue recorded for this period"
    >
      <div className="dashboard-revenue-empty-grid" aria-hidden="true" />

      <div className="dashboard-revenue-empty-card">
        <span className="dashboard-revenue-empty-icon" aria-hidden="true">
          <TrendingUp size={19} />
        </span>

        <div className="dashboard-revenue-empty-copy">
          <strong>No paid revenue yet</strong>
          <p>Paid orders will build your revenue analytics here.</p>
        </div>

        <div className="dashboard-revenue-empty-total">
          <small>PERIOD TOTAL</small>
          <strong>{formatCurrency(0)}</strong>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  return (
    <span className={`order-status is-${status.toLowerCase()}`}>
      <span />
      {status}
    </span>
  );
}

function OrderDialog({ order, onClose }) {
  if (!order) return null;

  return (
    <div
      className="dashboard-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="dashboard-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-dialog-title"
      >
        <div className="dashboard-modal-header">
          <div>
            <p>ORDER DETAILS</p>
            <h2 id="order-dialog-title">{order.id}</h2>
          </div>

          <button
            onClick={onClose}
            className="dashboard-modal-close"
            aria-label="Close"
          >
            <X size={19} />
          </button>
        </div>

        <div className="order-detail-grid">
          <span>Customer</span>
          <strong>{order.customer}</strong>

          <span>Table</span>
          <strong>{order.table}</strong>

          <span>Items</span>
          <strong>{order.items}</strong>

          <span>Payment</span>
          <strong>{order.payment}</strong>

          <span>Order status</span>
          <StatusBadge status={order.status} />

          <span>Amount</span>
          <strong>{formatCurrency(order.amount)}</strong>
        </div>

        <button
          className="dashboard-secondary-button"
          onClick={onClose}
        >
          Close details
        </button>
      </section>
    </div>
  );
}

export default function SuperAdminDashboard() {
  const { dateRange = "week", searchQuery = "" } =
    useOutletContext() || {};
  const { token } = useAuth();

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderFilter, setOrderFilter] = useState("All");

  useEffect(() => {
    let cancelled = false;

    const fetchDashboard = async () => {
      if (!token) {
        setError("Authentication token not found. Please log in again.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_BASE_URL}/super-admin/dashboard?range=${encodeURIComponent(dateRange)}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to fetch dashboard data."
          );
        }

        if (!cancelled) {
          setDashboard(result);
        }
      } catch (fetchError) {
        console.error("Super Admin Dashboard Error:", fetchError);
        if (!cancelled) {
          setError(
            fetchError.message || "Unable to fetch dashboard data."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchDashboard();
    return () => {
      cancelled = true;
    };
  }, [dateRange, token]);

  const metrics = dashboard?.metrics || {};
  const dashboardMetrics = [
    {
      label: "Total revenue",
      value: formatCurrency(metrics.totalRevenue),
      caption: `Paid orders: ${currency.format(metrics.paidOrders || 0)}`,
      icon: CircleDollarSign,
      color: "green",
      variant: "primary",
    },
    {
      label: "Today's sales",
      value: formatCurrency(metrics.todaySales),
      caption: `Paid orders today: ${currency.format(metrics.paidOrdersToday || 0)}`,
      icon: TrendingUp,
      color: "blue",
      variant: "primary",
    },
    {
      label: "Total orders",
      value: currency.format(metrics.totalOrders || 0),
      caption: "All recorded orders",
      icon: ShoppingBag,
      color: "purple",
      variant: "primary",
    },
    {
      label: "Orders today",
      value: currency.format(metrics.todayOrders || 0),
      caption: "Recorded today",
      icon: Clock3,
      color: "orange",
      variant: "primary",
    },
    {
      label: "Pending orders",
      value: currency.format(metrics.pendingOrders || 0),
      caption: "Current status",
      icon: Clock3,
      color: "red",
    },
    {
      label: "Completed orders",
      value: currency.format(metrics.completedOrders || 0),
      caption: "Current status",
      icon: CheckCircle2,
      color: "green",
    },
    {
      label: "Cancelled orders",
      value: currency.format(metrics.cancelledOrders || 0),
      caption: "Current status",
      icon: XCircle,
      color: "blue",
    },
    {
      label: "Average order value",
      value: formatCurrency(metrics.averageOrderValue),
      caption: "Paid orders",
      icon: PackageCheck,
      color: "purple",
    },
  ];
  const chartData = dashboard?.revenueChart || [];
  const topItems = (dashboard?.topItems || []).slice(0, 4);
  const itemColors = ["#d99020", "#39a66c", "#4389e8", "#a354d3"];
  const topItemRevenue = topItems.reduce(
    (total, item) => total + (Number(item.revenue) || 0),
    0
  );
  const showingCatalogFallback = topItems.some(
    (item) => item.isCatalogFallback
  );
  const topItemData = topItems.map((item, index) => ({
    name: item.name,
    image: item.image,
    isCatalogFallback: item.isCatalogFallback,
    share: topItemRevenue
      ? Math.round((Number(item.revenue) / topItemRevenue) * 100)
      : 0,
    color: itemColors[index % itemColors.length],
  }));
  const rangeLabel = {
    today: "today",
    week: "the last 7 days",
    month: "the last 30 days",
    year: "this year",
  }[dateRange] || "the last 7 days";

  const filteredOrders = useMemo(() => {
    const query = String(searchQuery).trim().toLowerCase();

    return (dashboard?.recentOrders || []).filter((order) => {
      const matchesFilter =
        orderFilter === "All" || order.status === orderFilter;
      const matchesSearch =
        !query ||
        [order.id, order.customer, order.table, order.status]
          .some((value) =>
            String(value ?? "").toLowerCase().includes(query)
          );

      return matchesFilter && matchesSearch;
    });
  }, [dashboard, orderFilter, searchQuery]);

  if (loading) {
    return (
      <div className="superadmin-dashboard" role="status">
        Loading current dashboard data...
      </div>
    );
  }

  if (error) {
    return (
      <div className="superadmin-dashboard">
        <p className="dashboard-form-error" role="alert">{error}</p>
      </div>
    );
  }

  return (
    <div className="superadmin-dashboard">
      <section className="dashboard-metrics" aria-label="Restaurant performance overview">
        {dashboardMetrics.map((metric) => (
          <MetricCard key={metric.label} metric={metric} />
        ))}
      </section>

      <section className="dashboard-primary-grid">
        <article className="dashboard-panel dashboard-revenue-panel">
          <div className="dashboard-panel-heading">
            <div className="dashboard-panel-title">
              <span className="dashboard-panel-title-icon" aria-hidden="true">
                <BarChart3 size={19} />
              </span>
              <div>
                <h2>Revenue performance</h2>
                <p>Paid revenue for {rangeLabel}</p>
              </div>
            </div>
            <span className="dashboard-panel-more" aria-hidden="true">
              <MoreHorizontal size={18} />
            </span>
          </div>

          <div className="dashboard-chart">
            {chartData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dashboardRevenueFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3285f5" stopOpacity={0.2} />
                      <stop offset="100%" stopColor="#3285f5" stopOpacity={0.015} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#e8edf3" strokeDasharray="0" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#637187", fontSize: 10 }} tickFormatter={formatChartLabel} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: "#637187", fontSize: 10 }} tickFormatter={(value) => value === 0 ? "₹0" : `₹${Math.round(value / 1000)}K`} />
                  <Tooltip content={<RevenueTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#3285f5"
                    strokeWidth={2.5}
                    fill="url(#dashboardRevenueFill)"
                    dot={{ r: 4, fill: "#fff", stroke: "#3285f5", strokeWidth: 2 }}
                    activeDot={{ r: 5 }}
                  >
                    {dateRange === "week" && chartData.length <= 7 && (
                      <LabelList
                        dataKey="revenue"
                        position="top"
                        formatter={formatCurrency}
                        className="dashboard-revenue-label"
                      />
                    )}
                  </Area>
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <RevenueEmptyState />
            )}
          </div>
        </article>

        <article className="dashboard-panel dashboard-category-panel">
          <div className="dashboard-panel-heading">
            <div className="dashboard-panel-title">
              <span className="dashboard-panel-title-icon is-warm" aria-hidden="true">
                <Trophy size={19} />
              </span>
              <div>
                <h2>Top-selling items</h2>
                <p>
                  {showingCatalogFallback
                    ? "Available menu items · no paid sales yet"
                    : "Share of top item revenue"}
                </p>
              </div>
            </div>
          </div>
          <div className="dashboard-top-items">
            {topItemData.length ? (
              <div className="dashboard-top-item-list">
                {topItemData.map((item) => (
                  <TopSellingItem key={item.name} item={item} />
                ))}
              </div>
            ) : (
              <div className="dashboard-top-items-empty">
                <Trophy size={25} />
                <strong>No paid item sales yet</strong>
                <p>Top sellers will appear after orders are paid.</p>
              </div>
            )}
          </div>
        </article>
      </section>

      <section className="dashboard-orders-section">
        <div className="dashboard-panel-heading">
          <div>
            <h2>Recent orders</h2>
            <p>Latest restaurant orders</p>
          </div>
          <div className="dashboard-order-filter" aria-label="Filter recent orders">
            {orderFilters.map((filter) => (
              <button
                type="button"
                key={filter}
                className={orderFilter === filter ? "is-active" : ""}
                onClick={() => setOrderFilter(filter)}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        <div className="dashboard-orders-table">
          {filteredOrders.length ? filteredOrders.map((order) => (
            <button
              type="button"
              className="dashboard-order-row"
              key={order.id}
              onClick={() => setSelectedOrder(order)}
            >
              <strong>{String(order.id)}</strong>
              <span>{String(order.customer)}</span>
              <span>Table {String(order.table)}</span>
              <span>{formatCurrency(order.amount)}</span>
              <StatusBadge status={String(order.status)} />
            </button>
          )) : <p>No matching orders found.</p>}
        </div>
      </section>

      {selectedOrder && (
        <OrderDialog order={selectedOrder} onClose={() => setSelectedOrder(null)} />
      )}
    </div>
  );
}