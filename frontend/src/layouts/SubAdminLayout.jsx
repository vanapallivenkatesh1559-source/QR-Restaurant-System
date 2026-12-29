
import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import SubAdminSidebar from "../components/subadmin/SubAdminSidebar";
import SubAdminNavbar from "../components/subadmin/SubAdminNavbar";

import "../styles/dashboard.css";
import "../styles/subadmin-dashboard.css";
import "../styles/admin-premium.css";

const pageTitles = {
  "/subadmin/dashboard": "Dashboard",
  "/subadmin/tables": "Table Management",
  "/subadmin/qr-codes": "QR Code Management",
  "/subadmin/orders": "Order Management",
  "/subadmin/kitchen": "Kitchen Display",
  "/subadmin/customers": "Customer Management",
  "/subadmin/employees": "Employee Management",
  "/subadmin/food-categories": "Food Categories",
  "/subadmin/menu-items": "Menu Items",
  "/subadmin/additives": "Additives & Extras",
  "/subadmin/extras": "Extras",
  "/subadmin/variants": "Food Variants",
  "/subadmin/payments": "Payments & Transactions",
  "/subadmin/offers": "Offers & Coupons",
  "/subadmin/reviews": "Customer Reviews",
};

export default function SubAdminLayout() {
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dateRange, setDateRange] = useState("week");
  const [searchQuery, setSearchQuery] = useState("");
  const [createOrderOpen, setCreateOrderOpen] = useState(false);

  const currentTitle =
    pageTitles[location.pathname] || "Sub Admin Dashboard";

  const handleCloseSidebar = () => {
    setSidebarOpen(false);
  };

  const handleOpenSidebar = () => {
    setSidebarOpen(true);
  };

  return (
    <div className="dashboard-layout subadmin-dashboard-layout">
      {/* SIDEBAR */}
      <SubAdminSidebar
        isOpen={sidebarOpen}
        onClose={handleCloseSidebar}
      />

      {/* MOBILE SIDEBAR OVERLAY */}
      {sidebarOpen && (
        <button
          type="button"
          className="dashboard-sidebar-scrim"
          aria-label="Close navigation"
          onClick={handleCloseSidebar}
        />
      )}

      {/* MAIN CONTENT */}
      <div className="dashboard-main">
        {/* NAVBAR */}
        <SubAdminNavbar
          title={currentTitle}
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onMenuClick={handleOpenSidebar}
          onCreateOrder={() => setCreateOrderOpen(true)}
        />

        {/* PAGE CONTENT */}
        <main className="dashboard-content">
          <Outlet
            context={{
              dateRange,
              setDateRange,
              searchQuery,
              setSearchQuery,
              createOrderOpen,
              setCreateOrderOpen,
              sidebarOpen,
              setSidebarOpen,
            }}
          />
        </main>
      </div>
    </div>
  );
}
