
import {
  ChevronDown,
  Menu,
  Search,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

// Safely convert primitive values into display text.
function getDisplayText(value, fallback = "") {
  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }

  return fallback;
}

export default function SuperAdminNavbar({
  title,
  dateRange = "week",
  onDateRangeChange,
  searchQuery = "",
  onSearchChange,
  onMenuClick,
}) {
  const auth = useAuth();

  const user = auth?.user;
  const logout = auth?.logout;

  // Safely read user information.
  const name = getDisplayText(user?.name, "Super Admin");
  const email = getDisplayText(user?.email, "");

  const displayTitle = getDisplayText(title, "Dashboard");
  const displaySearch = getDisplayText(searchQuery, "");

  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase() || "SA";

  const handleSearchChange = (event) => {
    if (typeof onSearchChange === "function") {
      onSearchChange(event.target.value);
    }
  };

  const handleDateChange = (event) => {
    if (typeof onDateRangeChange === "function") {
      onDateRangeChange(event.target.value);
    }
  };

  const handleLogout = () => {
    if (typeof logout === "function") {
      logout();
    }
  };

  return (
    <header className="dashboard-header">

      {/* HEADER MAIN */}
      <div className="dashboard-header-main">

        <button
          type="button"
          className="dashboard-mobile-menu"
          onClick={onMenuClick}
          aria-label="Open navigation"
        >
          <Menu size={21} />
        </button>

        {/* PAGE TITLE */}
        <div className="dashboard-header-title">
          <p>GOOD AFTERNOON, {name.toUpperCase()}</p>
          <h1>{displayTitle}</h1>
        </div>

        {/* HEADER ACTIONS */}
        <div className="dashboard-header-actions">
          {/* PROFILE */}
          <details className="dashboard-popover dashboard-profile-popover">
            <summary className="dashboard-profile-trigger">

              <span className="dashboard-avatar">
                {initials}
              </span>

              <span className="dashboard-profile-copy">
                <strong>{name}</strong>
                <small>Super Admin</small>
              </span>

              <ChevronDown size={15} />
            </summary>

            <div className="dashboard-popover-panel dashboard-profile-panel">

              {email && (
                <span className="dashboard-profile-email">
                  {email}
                </span>
              )}

              <button
                type="button"
                onClick={handleLogout}
              >
                Sign out
              </button>

            </div>
          </details>

        </div>
      </div>

      {/* DASHBOARD TOOLBAR */}
      <div className="dashboard-toolbar">

        {/* SEARCH */}
        <label className="dashboard-search">
          <Search size={17} />

          <input
            type="search"
            value={displaySearch}
            onChange={handleSearchChange}
            placeholder="Search orders, customers..."
            aria-label="Search dashboard"
          />
        </label>

        {/* DATE RANGE */}
        <label className="dashboard-select-wrap dashboard-date-select">
          <select
            value={dateRange}
            onChange={handleDateChange}
            aria-label="Select date range"
          >
            <option value="today">Today</option>
            <option value="week">Last 7 days</option>
            <option value="month">Last 30 days</option>
            <option value="year">This year</option>
          </select>
        </label>

      </div>
    </header>
  );
}
