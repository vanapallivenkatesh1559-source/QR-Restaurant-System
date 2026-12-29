
import { Search, RotateCcw, Filter } from "lucide-react";

export default function ReviewFilters({
  searchQuery,
  setSearchQuery,
  filters,
  setFilters,
  onReset,
}) {
  const handleFilterChange = (name, value) => {
    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  return (
    <div className="review-filters">
      <div className="review-filter-heading">
        <div className="review-filter-title">
          <Filter size={18} />
          <h3>Filter Customer Reviews</h3>
        </div>

        <button
          type="button"
          className="review-reset-btn"
          onClick={onReset}
        >
          <RotateCcw size={15} />
          Reset Filters
        </button>
      </div>

      <div className="review-filter-controls">
        {/* Search */}
        <div className="review-search-box">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search customer, order ID or review..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Rating Filter */}
        <select
          value={filters.rating}
          onChange={(e) =>
            handleFilterChange("rating", e.target.value)
          }
        >
          <option value="All">All Ratings</option>
          <option value="5">5 Stars</option>
          <option value="4">4 Stars</option>
          <option value="3">3 Stars</option>
          <option value="2">2 Stars</option>
          <option value="1">1 Star</option>
        </select>

        {/* Status Filter */}
        <select
          value={filters.status}
          onChange={(e) =>
            handleFilterChange("status", e.target.value)
          }
        >
          <option value="All">All Status</option>
          <option value="Published">Published</option>
          <option value="Hidden">Hidden</option>
          <option value="Flagged">Flagged</option>
        </select>

        {/* Table Filter */}
        <select
          value={filters.tableNumber}
          onChange={(e) =>
            handleFilterChange("tableNumber", e.target.value)
          }
        >
          <option value="All">All Tables</option>
          {Array.from({ length: 8 }, (_, index) => (
            <option key={index} value={`T${String(index + 1).padStart(2, "0")}`}>
              Table {String(index + 1).padStart(2, "0")}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
