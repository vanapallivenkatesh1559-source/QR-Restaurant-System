
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Download,
  Eye,
  IndianRupee,
  Search,
  RefreshCw,
  ShoppingBag,
  UserCheck,
  UserX,
  Users,
  X,
} from "lucide-react";

import {
  getCustomerRestaurants,
  getCustomerOrders,
  getCustomers,
  updateCustomerStatus,
} from "../../services/customerService";

import "../../styles/Customers.css";

// ==========================================
// HELPERS
// ==========================================

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  return Number.isNaN(parsedDate.getTime())
    ? "—"
    : parsedDate.toLocaleDateString("en-IN");
};

const escapeCSV = (value) =>
  `"${String(value ?? "").replace(/"/g, '""')}"`;

// ==========================================
// STAT COMPONENTS
// ==========================================

function CustomerStat({ icon, label, value }) {
  return (
    <div className="customer-stat-card">
      <div className="customer-stat-icon">
        {icon}
      </div>

      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function CustomerDetail({ label, value }) {
  return (
    <div className="customer-detail-item">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function Customers() {
  // ========================================
  // CUSTOMER STATES
  // ========================================

  const [customers, setCustomers] = useState([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerOrders, setCustomerOrders] = useState([]);

  const [loading, setLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [updatingCustomer, setUpdatingCustomer] = useState(null);

  const [error, setError] = useState("");

  // ========================================
  // RESTAURANT STATES
  // ========================================

  const [restaurants, setRestaurants] = useState([]);
  const [restaurantsLoading, setRestaurantsLoading] = useState(false);
  const [restaurantId, setRestaurantId] = useState("");

  // ========================================
  // CURRENT USER
  // ========================================

  const currentUser = useMemo(() => {
    try {
      return JSON.parse(
        localStorage.getItem("restaurantos.user") || "null"
      );
    } catch {
      return null;
    }
  }, []);

  const isSuperAdmin = currentUser?.role === "super_admin";
  const isSubAdmin = currentUser?.role === "sub_admin";

  // ========================================
  // LOAD RESTAURANTS FOR SUPER ADMIN
  // ========================================

  useEffect(() => {
    if (!isSuperAdmin) return;

    let cancelled = false;

    const loadRestaurants = async () => {
      try {
        setRestaurantsLoading(true);
        setError("");

        const restaurantList = await getCustomerRestaurants();

        if (cancelled) return;

        setRestaurants(restaurantList);

        if (restaurantList.length > 0) {
          setRestaurantId((previous) => {
            const exists = restaurantList.some(
              (restaurant) =>
                String(restaurant._id) === String(previous)
            );

            return exists
              ? previous
              : String(
                  (
                    restaurantList.find(
                      (restaurant) =>
                        Number(restaurant.orderCount) > 0
                    ) || restaurantList[0]
                  )._id
                );
          });
        } else {
          setRestaurantId("");
          setCustomers([]);
          setError(
            "No restaurants found. Please create a restaurant first."
          );
        }
      } catch (err) {
        if (cancelled) return;

        console.error("Restaurant loading error:", err);

        setRestaurants([]);
        setRestaurantId("");
        setCustomers([]);

        setError(
          err.message || "Unable to load restaurants."
        );
      } finally {
        if (!cancelled) {
          setRestaurantsLoading(false);
        }
      }
    };

    loadRestaurants();

    return () => {
      cancelled = true;
    };
  }, [isSuperAdmin]);

  // ========================================
  // LOAD CUSTOMERS FROM MONGODB
  // ========================================

  const loadCustomers = useCallback(async () => {
    if (isSuperAdmin && !restaurantId) {
      setCustomers([]);
      setLoading(false);

      // Avoid replacing the restaurant-loading error.
      if (!restaurantsLoading && restaurants.length > 0) {
        setError("Please select a restaurant to view customers.");
      }

      return;
    }

    if (!isSuperAdmin && !isSubAdmin) {
      setCustomers([]);
      setLoading(false);
      setError("Unauthorized user role.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const data = await getCustomers(
        isSuperAdmin ? restaurantId : null
      );

      setCustomers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Customer loading error:", err);

      setCustomers([]);
      setError(
        err.message || "Unable to load customers."
      );
    } finally {
      setLoading(false);
    }
  }, [
    isSuperAdmin,
    isSubAdmin,
    restaurantId,
    restaurantsLoading,
    restaurants.length,
  ]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  // ========================================
  // RESTAURANT SELECTION
  // ========================================

  const handleRestaurantChange = (event) => {
    const selectedId = event.target.value;

    setRestaurantId(selectedId);

    setCustomers([]);
    setSelectedCustomer(null);
    setCustomerOrders([]);

    setSearch("");
    setStatusFilter("All");
  };

  // ========================================
  // FILTER CUSTOMERS
  // ========================================

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return customers.filter((customer) => {
      const matchesSearch = [
        customer.name,
        customer.phone,
        customer.email,
        customer.id,
      ].some((value) =>
        String(value ?? "").toLowerCase().includes(query)
      );

      const matchesStatus =
        statusFilter === "All" ||
        customer.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [customers, search, statusFilter]);

  // ========================================
  // CUSTOMER STATISTICS
  // ========================================

  const stats = useMemo(
    () => ({
      total: customers.length,

      active: customers.filter(
        (customer) => customer.status === "Active"
      ).length,

      inactive: customers.filter(
        (customer) => customer.status === "Inactive"
      ).length,

      orders: customers.reduce(
        (total, customer) =>
          total + (Number(customer.totalOrders) || 0),
        0
      ),

      spending: customers.reduce(
        (total, customer) =>
          total + (Number(customer.totalSpent) || 0),
        0
      ),
    }),
    [customers]
  );

  // ========================================
  // CUSTOMER ORDER HISTORY
  // ========================================

  const handleViewCustomer = async (customer) => {
    setSelectedCustomer(customer);
    setCustomerOrders([]);

    try {
      setOrdersLoading(true);

      const orders = await getCustomerOrders(
        customer.id,
        isSuperAdmin ? restaurantId : null
      );

      setCustomerOrders(
        Array.isArray(orders) ? orders : []
      );
    } catch (err) {
      console.error("Customer order history error:", err);

      window.alert(
        err.message || "Unable to load customer order history."
      );
    } finally {
      setOrdersLoading(false);
    }
  };

  // ========================================
  // UPDATE CUSTOMER STATUS
  // ========================================

  const handleStatusChange = async (customer) => {
    const nextStatus =
      customer.status === "Active" ? "Inactive" : "Active";

    try {
      setUpdatingCustomer(customer.id);

      await updateCustomerStatus(
        customer.id,
        nextStatus,
        isSuperAdmin ? restaurantId : null
      );

      await loadCustomers();

      if (selectedCustomer?.id === customer.id) {
        setSelectedCustomer((previous) =>
          previous
            ? { ...previous, status: nextStatus }
            : null
        );
      }
    } catch (err) {
      console.error("Customer status update error:", err);

      window.alert(
        err.message || "Unable to update customer status."
      );
    } finally {
      setUpdatingCustomer(null);
    }
  };

  // ========================================
  // EXPORT CSV
  // ========================================

  const handleExport = () => {
    if (filteredCustomers.length === 0) {
      window.alert("No customers available to export.");
      return;
    }

    const headers = [
      "Customer ID",
      "Name",
      "Phone",
      "Email",
      "Total Orders",
      "Completed Orders",
      "Total Spending",
      "Status",
      "First Order",
      "Last Order",
    ];

    const rows = filteredCustomers.map((customer) => [
      customer.id,
      customer.name,
      customer.phone,
      customer.email,
      customer.totalOrders,
      customer.completedOrders,
      customer.totalSpent,
      customer.status,
      formatDate(customer.firstOrderDate),
      formatDate(customer.lastOrderDate),
    ]);

    const csvContent = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) =>
        row.map(escapeCSV).join(",")
      ),
    ].join("\n");

    const blob = new Blob(
      ["\uFEFF", csvContent],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "customer-management.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  // ========================================
  // UI
  // ========================================

  return (
    <div className="customers-page">

      {/* PAGE HEADING */}

      <div className="customers-heading">
        <div>
          <span className="customers-eyebrow">
            CUSTOMER MANAGEMENT
          </span>

          <h2>Customers</h2>

          <p>View customers and their order activity.</p>
        </div>

        <div className="customers-heading-actions">
          <button
            type="button"
            className="customer-btn secondary"
            onClick={loadCustomers}
            disabled={loading || (isSuperAdmin && !restaurantId)}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            type="button"
            className="customer-btn primary"
            onClick={handleExport}
            disabled={loading || customers.length === 0}
          >
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>

      {/* SUPER ADMIN RESTAURANT SELECTOR */}

      {isSuperAdmin && (
        <div
          className="customers-toolbar"
          style={{ marginBottom: "18px" }}
        >
          <div>
            <strong>Select Restaurant</strong>

            <p>
              Choose a restaurant to view its customers.
            </p>
          </div>

          <select
            value={restaurantId}
            disabled={
              restaurantsLoading || restaurants.length === 0
            }
            onChange={handleRestaurantChange}
            aria-label="Select restaurant"
          >
            <option value="">
              {restaurantsLoading
                ? "Loading restaurants..."
                : "Select Restaurant"}
            </option>

            {restaurants.map((restaurant) => (
              <option
                key={restaurant._id}
                value={restaurant._id}
              >
                {restaurant.restaurantName} — {restaurant.orderCount} orders — {String(restaurant._id).slice(-6)}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* ERROR / NOTICE */}

      {error && (
        <div className="customers-demo-notice">
          <strong>NOTICE</strong>
          {" "}{error}
        </div>
      )}

      {/* CUSTOMER STATISTICS */}

      <div className="customers-stats">
        <CustomerStat
          icon={<Users size={19} />}
          label="Total Customers"
          value={stats.total}
        />

        <CustomerStat
          icon={<UserCheck size={19} />}
          label="Active Customers"
          value={stats.active}
        />

        <CustomerStat
          icon={<UserX size={19} />}
          label="Inactive Customers"
          value={stats.inactive}
        />

        <CustomerStat
          icon={<ShoppingBag size={19} />}
          label="Total Orders"
          value={stats.orders}
        />

        <CustomerStat
          icon={<IndianRupee size={19} />}
          label="Total Spending"
          value={formatCurrency(stats.spending)}
        />
      </div>

      {/* CUSTOMER TABLE */}

      <div className="customers-content">

        {/* TOOLBAR */}

        <div className="customers-toolbar">
          <div className="customers-search">
            <Search size={17} />

            <input
              type="text"
              placeholder="Search name, phone, email or customer ID..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value)
            }
            aria-label="Filter customers by status"
          >
            <option value="All">All Customers</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        {/* TABLE */}

        <div className="customers-table-wrap">
          <table className="customers-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Contact</th>
                <th>Total Orders</th>
                <th>Completed</th>
                <th>Total Spending</th>
                <th>Last Order</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="customers-empty">
                    Loading customers from database...
                  </td>
                </tr>
              ) : filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan="8" className="customers-empty">
                    {error
                      ? "Unable to load customers."
                      : "No customers found."}
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      <div className="customer-name-cell">
                        <div className="customer-avatar">
                          {customer.name
                            ?.charAt(0)
                            ?.toUpperCase() || "C"}
                        </div>

                        <div>
                          <strong>{customer.name}</strong>
                          <small>{customer.id}</small>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div>{customer.phone || "—"}</div>

                      <small>
                        {customer.email || "Email not provided"}
                      </small>
                    </td>

                    <td>{customer.totalOrders}</td>

                    <td>{customer.completedOrders}</td>

                    <td className="customer-amount">
                      {formatCurrency(customer.totalSpent)}
                    </td>

                    <td>
                      {formatDate(customer.lastOrderDate)}
                    </td>

                    <td>
                      <span
                        className={`customer-status ${
                          customer.status === "Active"
                            ? "active"
                            : "inactive"
                        }`}
                      >
                        {customer.status}
                      </span>
                    </td>

                    <td>
                      <div className="customer-actions">
                        <button
                          type="button"
                          title="View customer"
                          aria-label={`View ${customer.name}`}
                          onClick={() =>
                            handleViewCustomer(customer)
                          }
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          type="button"
                          disabled={
                            updatingCustomer === customer.id
                          }
                          title={
                            customer.status === "Active"
                              ? "Deactivate customer"
                              : "Activate customer"
                          }
                          aria-label={`${
                            customer.status === "Active"
                              ? "Deactivate"
                              : "Activate"
                          } ${customer.name}`}
                          onClick={() =>
                            handleStatusChange(customer)
                          }
                        >
                          {customer.status === "Active" ? (
                            <UserX size={16} />
                          ) : (
                            <UserCheck size={16} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* FOOTER */}

        <div className="customers-table-footer">
          Showing {filteredCustomers.length} of {customers.length} customers
        </div>
      </div>

      {/* CUSTOMER DETAILS MODAL */}

      {selectedCustomer && (
        <div
          className="customer-modal-overlay"
          onClick={() => setSelectedCustomer(null)}
        >
          <div
            className="customer-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="customer-modal-header">
              <div>
                <span>CUSTOMER DETAILS</span>
                <h3>{selectedCustomer.name}</h3>
              </div>

              <button
                type="button"
                aria-label="Close customer details"
                onClick={() => setSelectedCustomer(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="customer-detail-grid">
              <CustomerDetail
                label="Customer ID"
                value={selectedCustomer.id}
              />

              <CustomerDetail
                label="Phone"
                value={selectedCustomer.phone || "—"}
              />

              <CustomerDetail
                label="Email"
                value={selectedCustomer.email || "Not provided"}
              />

              <CustomerDetail
                label="Status"
                value={selectedCustomer.status}
              />

              <CustomerDetail
                label="Total Orders"
                value={selectedCustomer.totalOrders}
              />

              <CustomerDetail
                label="Completed Orders"
                value={selectedCustomer.completedOrders}
              />

              <CustomerDetail
                label="Total Spending"
                value={formatCurrency(selectedCustomer.totalSpent)}
              />

              <CustomerDetail
                label="First Order"
                value={formatDate(selectedCustomer.firstOrderDate)}
              />

              <CustomerDetail
                label="Last Order"
                value={formatDate(selectedCustomer.lastOrderDate)}
              />
            </div>

            <h4 className="customer-history-title">
              Order History
            </h4>

            <div className="customer-history-table-wrap">
              <table className="customers-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Table</th>
                    <th>Amount</th>
                    <th>Payment</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>

                <tbody>
                  {ordersLoading ? (
                    <tr>
                      <td colSpan="6" className="customers-empty">
                        Loading order history...
                      </td>
                    </tr>
                  ) : customerOrders.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="customers-empty">
                        No order history available.
                      </td>
                    </tr>
                  ) : (
                    customerOrders.map((order, index) => (
                      <tr key={order.id || index}>
                        <td>{order.id}</td>
                        <td>{order.table || "—"}</td>
                        <td>{formatCurrency(order.total)}</td>
                        <td>{order.paymentStatus || "—"}</td>
                        <td>{order.status || "—"}</td>
                        <td>{formatDate(order.date)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
