
import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import SuperAdminSidebar from "../components/superadmin/SuperAdminSidebar";
import SuperAdminNavbar from "../components/superadmin/SuperAdminNavbar";

import "../styles/dashboard.css";
import "../styles/admin-premium.css";

const titles = {
  // Dashboard
  "/superadmin/dashboard": "Dashboard",

  // Restaurant Management
  "/superadmin/restaurants": "Restaurant Management",
  "/superadmin/restaurants/add": "Add Restaurant",

  // Branch Management
  "/superadmin/branches": "Branch Management",
  "/superadmin/branches/add": "Add Branch",

  // Table Management
  "/superadmin/tables": "Table Management",

  // QR Code Management
  "/superadmin/qr-codes": "QR Code Management",

  // Order Management
  "/superadmin/orders": "Order Management",

  // Kitchen Display System
  "/superadmin/kitchen": "Kitchen Display System",

  // Customer Management
  "/superadmin/customers": "Customer Management",

  // Employee Management
  "/superadmin/employees": "Employee Management",

  // Payments & Transactions
  "/superadmin/payments": "Payments & Transactions",

  // Offers & Coupons
  "/superadmin/offers": "Offers & Coupons",

  // Customer Reviews & Ratings
  "/superadmin/reviews": "Customer Reviews & Ratings",

  // System Settings
  "/superadmin/settings": "System Settings",

  // Sub Admin Management
  "/superadmin/subadmins": "Sub Admin Management",
  "/superadmin/subadmins/create": "Create Sub Admin",

  // Food Management
  "/superadmin/food-categories": "Food Categories",
  "/superadmin/menu-items": "Menu Items",
  "/superadmin/additives": "Additives",
  "/superadmin/extras": "Extras",
  "/superadmin/variants": "Food Variants",
};

export default function SuperAdminLayout() {
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dateRange, setDateRange] = useState("week");
  const [searchQuery, setSearchQuery] = useState("");

  const pageTitle =
    titles[location.pathname] ||
    (location.pathname.startsWith("/superadmin/restaurants/")
      ? "Restaurant Details"
      : location.pathname.startsWith("/superadmin/branches/")
        ? "Branch Details"
        : "Restaurant Management");

  const handleCloseSidebar = () => {
    setSidebarOpen(false);
  };

  const handleOpenSidebar = () => {
    setSidebarOpen(true);
  };

  return (
    <div className="dashboard-layout">
      {/* Sidebar */}
      <SuperAdminSidebar
        isOpen={sidebarOpen}
        onClose={handleCloseSidebar}
      />

      {/* Sidebar Overlay */}
      {sidebarOpen && (
        <button
          type="button"
          className="dashboard-sidebar-scrim"
          aria-label="Close navigation"
          onClick={handleCloseSidebar}
        />
      )}

      {/* Main Content */}
      <div className="dashboard-main">
        {/* Navbar */}
        <SuperAdminNavbar
          title={pageTitle}
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onMenuClick={handleOpenSidebar}
        />

        {/* Page Content */}
        <main className="dashboard-content">
          <Outlet
            context={{
              dateRange,
              setDateRange,
              searchQuery,
              setSearchQuery,
              sidebarOpen,
              setSidebarOpen,
            }}
          />
        </main>
      </div>
    </div>
  );
}
