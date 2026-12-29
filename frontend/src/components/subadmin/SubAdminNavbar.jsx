
import {
  Bell,
  ChevronDown,
  Menu,
  Plus,
  Search,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

export default function SubAdminNavbar({
  title,
  dateRange,
  onDateRangeChange,
  searchQuery,
  onSearchChange,
  onMenuClick,
  onCreateOrder,
}) {
  const { user, logout } = useAuth();

  const name = user?.name || "Sub Admin";

  return (
    <header className="dashboard-header">
      <div className="dashboard-header-main">
        {/* Mobile Menu */}
        <button
          type="button"
          className="dashboard-mobile-menu"
          onClick={onMenuClick}
          aria-label="Open navigation"
        >
          <Menu size={21} />
        </button>

        {/* Page Title */}
        <div className="dashboard-header-title">
          <p>RESTAURANTOS · MANAGEMENT CONSOLE</p>
          <h1>{title || "Dashboard"}</h1>
        </div>

        {/* Header Actions */}
        <div className="dashboard-header-actions">
          {/* Create Order */}
          <button
            type="button"
            className="dashboard-create-order"
            onClick={onCreateOrder}
            aria-label="Create new order"
          >
            <Plus size={17} />
            <span>New Order</span>
          </button>

          {/* Notifications */}
          <details className="dashboard-popover">
            <summary
              className="dashboard-icon-button"
              aria-label="Notifications, 2 unread"
            >
              <Bell size={19} />
              <span className="dashboard-unread-count">2</span>
            </summary>

            <div className="dashboard-popover-panel dashboard-notification-panel">
              <div className="dashboard-popover-heading">
                <strong>Notifications</strong>
                <span>2 new</span>
              </div>

              <div className="dashboard-notification-item">
                <span className="dashboard-notification-marker" />

                <span>
                  <strong>New table order</strong>
                  <small>Table 08 · 2 min ago</small>
                </span>
              </div>

              <div className="dashboard-notification-item">
                <span className="dashboard-notification-marker" />

                <span>
                  <strong>Kitchen ticket ready</strong>
                  <small>Order #QR-2479 · 8 min ago</small>
                </span>
              </div>
            </div>
          </details>

          {/* Profile */}
          <details className="dashboard-popover dashboard-profile-popover">
            <summary className="dashboard-profile-trigger">
              <span className="dashboard-avatar">
                {name.slice(0, 1).toUpperCase()}
              </span>

              <span className="dashboard-profile-copy">
                <strong>{name}</strong>
                <small>Sub Admin</small>
              </span>

              <ChevronDown size={15} />
            </summary>

            <div className="dashboard-popover-panel dashboard-profile-panel">
              <span className="dashboard-profile-email">
                {user?.email || "No email available"}
              </span>

              <button
                type="button"
                onClick={logout}
              >
                Sign out
              </button>
            </div>
          </details>
        </div>
      </div>

      {/* Toolbar */}
      <div className="dashboard-toolbar">
        {/* Search */}
        <label className="dashboard-search">
          <Search size={17} />

          <input
            type="search"
            value={searchQuery || ""}
            onChange={(event) =>
              onSearchChange?.(event.target.value)
            }
            placeholder="Search orders, tables, customers..."
            aria-label="Search restaurant dashboard"
          />
        </label>

        {/* Date Range */}
        <label className="dashboard-select-wrap dashboard-date-select">
          <select
            value={dateRange || "week"}
            onChange={(event) =>
              onDateRangeChange?.(event.target.value)
            }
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
