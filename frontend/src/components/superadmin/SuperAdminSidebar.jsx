
import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";

import {
  Briefcase,
  ChefHat,
  ChevronDown,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  LogOut,
  QrCode,
  Settings,
  ShoppingBag,
  Star,
  Table2,
  Tags,
  Utensils,
  Users,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

// ==================================
// FOOD MENU ITEMS
// ==================================

const foodMenuItems = [
  {
    label: "Food Categories",
    path: "/superadmin/food-categories",
    icon: Tags,
  },
  {
    label: "Menu Items",
    path: "/superadmin/menu-items",
    icon: Utensils,
  },
  {
    label: "Additives",
    path: "/superadmin/additives",
    icon: ClipboardList,
  },
  {
    label: "Extras",
    path: "/superadmin/extras",
    icon: ShoppingBag,
  },
  {
    label: "Variants",
    path: "/superadmin/variants",
    icon: Settings,
  },
];

export default function SuperAdminSidebar({ isOpen, onClose }) {
  const { logout } = useAuth();
  const location = useLocation();

  // Check active Food Menu route
  const isFoodMenuActive = foodMenuItems.some(
    (item) =>
      location.pathname === item.path ||
      location.pathname.startsWith(`${item.path}/`)
  );

  const [foodMenuOpen, setFoodMenuOpen] = useState(isFoodMenuActive);

  const showFoodMenu = foodMenuOpen || isFoodMenuActive;

  // Navigation active class
  const navClass = ({ isActive }) =>
    `dashboard-nav-link${isActive ? " is-active" : ""}`;

  return (
    <aside
      className={`dashboard-sidebar${isOpen ? " is-open" : ""}`}
      aria-label="Main navigation"
    >
      {/* BRAND */}

      <NavLink
        className="dashboard-brand"
        to="/superadmin/dashboard"
        onClick={onClose}
      >
        <span className="dashboard-brand-mark">
          <Utensils size={21} />
        </span>

        <span className="dashboard-brand-copy">
          <strong>RestaurantOS</strong>
          <small>ADMIN CONSOLE</small>
        </span>
      </NavLink>

      <div className="dashboard-sidebar-scroll">

        {/* WORKSPACE */}

        <p className="dashboard-nav-heading">
          WORKSPACE
        </p>

        <nav className="dashboard-nav">

          {/* DASHBOARD */}

          <NavLink
            to="/superadmin/dashboard"
            end
            onClick={onClose}
            className={navClass}
          >
            <LayoutDashboard size={18} strokeWidth={1.8} />
            <span>Dashboard</span>
          </NavLink>

          {/* TABLE MANAGEMENT */}

          <NavLink
            to="/superadmin/tables"
            onClick={onClose}
            className={navClass}
          >
            <Table2 size={18} strokeWidth={1.8} />
            <span>Table Management</span>
          </NavLink>

          {/* QR CODE MANAGEMENT */}

          <NavLink
            to="/superadmin/qr-codes"
            onClick={onClose}
            className={navClass}
          >
            <QrCode size={18} strokeWidth={1.8} />
            <span>QR Code Management</span>
          </NavLink>

          {/* ORDER MANAGEMENT */}

          <NavLink
            to="/superadmin/orders"
            onClick={onClose}
            className={navClass}
          >
            <ShoppingBag size={18} strokeWidth={1.8} />
            <span>Order Management</span>
          </NavLink>

          {/* KITCHEN DISPLAY */}

          <NavLink
            to="/superadmin/kitchen"
            onClick={onClose}
            className={navClass}
          >
            <ChefHat size={18} strokeWidth={1.8} />
            <span>Kitchen Display System</span>
          </NavLink>

          {/* CUSTOMER MANAGEMENT */}

          <NavLink
            to="/superadmin/customers"
            onClick={onClose}
            className={navClass}
          >
            <Users size={18} strokeWidth={1.8} />
            <span>Customer Management</span>
          </NavLink>

          {/* EMPLOYEE MANAGEMENT */}

          <NavLink
            to="/superadmin/employees"
            onClick={onClose}
            className={navClass}
          >
            <Briefcase size={18} strokeWidth={1.8} />
            <span>Employee Management</span>
          </NavLink>

          {/* PAYMENTS */}

          <NavLink
            to="/superadmin/payments"
            onClick={onClose}
            className={navClass}
          >
            <CreditCard size={18} strokeWidth={1.8} />
            <span>Payments & Transactions</span>
          </NavLink>

          {/* OFFERS */}

          <NavLink
            to="/superadmin/offers"
            onClick={onClose}
            className={navClass}
          >
            <Tags size={18} strokeWidth={1.8} />
            <span>Offers & Coupons</span>
          </NavLink>

          {/* CUSTOMER REVIEWS */}

          <NavLink
            to="/superadmin/reviews"
            onClick={onClose}
            className={navClass}
          >
            <Star size={18} strokeWidth={1.8} />
            <span>Customer Reviews</span>
          </NavLink>

          {/* FOOD MENU DROPDOWN */}

          <button
            type="button"
            className={`dashboard-nav-link dashboard-nav-toggle${
              showFoodMenu ? " is-expanded" : ""
            }${isFoodMenuActive ? " is-active" : ""}`}
            onClick={() => setFoodMenuOpen((previous) => !previous)}
            aria-expanded={showFoodMenu}
          >
            <Utensils size={18} strokeWidth={1.8} />
            <span>Food Menu</span>

            <ChevronDown
              size={16}
              className="dashboard-nav-chevron"
            />
          </button>

          {showFoodMenu && (
            <div className="dashboard-nav-children">
              {foodMenuItems.map(({ label, path, icon: Icon }) => (
                <NavLink
                  key={path}
                  to={path}
                  onClick={onClose}
                  className={navClass}
                >
                  <Icon size={17} strokeWidth={1.8} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          )}

          {/* SYSTEM SETTINGS */}

          <NavLink
            to="/superadmin/settings"
            onClick={onClose}
            className={navClass}
          >
            <Settings size={18} strokeWidth={1.8} />
            <span>System Settings</span>
          </NavLink>

          {/* SUB ADMIN MANAGEMENT */}

          <NavLink
            to="/superadmin/subadmins"
            onClick={onClose}
            className={navClass}
          >
            <Users size={18} strokeWidth={1.8} />
            <span>Sub Admins</span>
          </NavLink>

        </nav>
      </div>

      {/* SIDEBAR BOTTOM */}

      <div className="dashboard-sidebar-bottom">

        <div className="dashboard-demo-status">
          <span className="dashboard-demo-dot" />
          <span>Demo workspace</span>
        </div>

        <button
          type="button"
          className="dashboard-logout"
          onClick={logout}
        >
          <LogOut size={18} strokeWidth={1.8} />
          <span>Logout</span>
        </button>

      </div>
    </aside>
  );
}
