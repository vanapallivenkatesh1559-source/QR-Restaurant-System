
import { Search, RotateCcw, Filter } from "lucide-react";

export default function OfferFilters({
  searchQuery,
  setSearchQuery,
  filters,
  setFilters,
  onReset,
  offers = [],
}) {
  const restaurants = [
    ...new Set(
      offers.flatMap((offer) => offer.applicableRestaurants || [])
        .filter((name) => name !== "All Restaurants")
    ),
  ].sort();

  const handleFilterChange = (name, value) => {
    setFilters((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  return (
    <div className="offer-filters">
      <div className="offer-filter-heading">
        <div>
          <Filter size={18} />
          <h3>Filter Offers</h3>
        </div>

        <button
          type="button"
          className="offer-reset-btn"
          onClick={onReset}
        >
          <RotateCcw size={15} />
          Reset Filters
        </button>
      </div>

      <div className="offer-filter-controls">
        {/* Search */}
        <div className="offer-search-box">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search coupon code or offer title..."
            value={searchQuery}
            onChange={(event) =>
              setSearchQuery(event.target.value)
            }
          />
        </div>

        {/* Status Filter */}
        <select
          value={filters.status}
          onChange={(event) =>
            handleFilterChange("status", event.target.value)
          }
        >
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Scheduled">Scheduled</option>
          <option value="Expired">Expired</option>
          <option value="Inactive">Inactive</option>
        </select>

        {/* Discount Type */}
        <select
          value={filters.discountType}
          onChange={(event) =>
            handleFilterChange("discountType", event.target.value)
          }
        >
          <option value="All">All Discount Types</option>
          <option value="Percentage">Percentage</option>
          <option value="Fixed">Fixed Amount</option>
        </select>

        {/* Restaurant Filter */}
        <select
          value={filters.restaurant}
          onChange={(event) =>
            handleFilterChange("restaurant", event.target.value)
          }
        >
          <option value="All">All Restaurants</option>

          {restaurants.map((restaurant) => (
            <option key={restaurant} value={restaurant}>
              {restaurant}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
