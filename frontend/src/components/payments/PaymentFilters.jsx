
import { Search, Filter, RotateCcw } from "lucide-react";

export default function PaymentFilters({
  searchQuery,
  setSearchQuery,
  filters,
  setFilters,
  onReset,
  payments = [],
}) {
  const restaurants = [
    ...new Set(
      payments.map((payment) => payment.restaurant).filter(Boolean)
    ),
  ];

  const handleFilterChange = (name, value) => {
    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  return (
    <div className="payment-filters-card">
      <div className="payment-filters-header">
        <div>
          <h3>
            <Filter size={18} />
            Filter Transactions
          </h3>
          <p>Search and filter payment records</p>
        </div>

        <button
          type="button"
          className="payment-reset-btn"
          onClick={onReset}
        >
          <RotateCcw size={15} />
          Reset Filters
        </button>
      </div>

      <div className="payment-filters-grid">
        <div className="payment-search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search order ID, transaction ID, customer..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <select
          value={filters.restaurant}
          onChange={(e) =>
            handleFilterChange("restaurant", e.target.value)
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
          value={filters.paymentMethod}
          onChange={(e) =>
            handleFilterChange("paymentMethod", e.target.value)
          }
        >
          <option value="All">All Payment Methods</option>
          <option value="COD">Pay at Counter</option>
          <option value="Online">Online (Razorpay)</option>
          <option value="UPI">UPI</option>
          <option value="Cash">Cash</option>
          <option value="Card">Card</option>
        </select>

        <select
          value={filters.paymentStatus}
          onChange={(e) =>
            handleFilterChange("paymentStatus", e.target.value)
          }
        >
          <option value="All">All Payment Status</option>
          <option value="Paid">Paid</option>
          <option value="Pending">Pending</option>
          <option value="Failed">Failed</option>
        </select>

        <input
          type="date"
          aria-label="Start date"
          value={filters.startDate}
          onChange={(e) =>
            handleFilterChange("startDate", e.target.value)
          }
        />

        <input
          type="date"
          aria-label="End date"
          value={filters.endDate}
          min={filters.startDate || undefined}
          onChange={(e) =>
            handleFilterChange("endDate", e.target.value)
          }
        />
      </div>
    </div>
  );
}
