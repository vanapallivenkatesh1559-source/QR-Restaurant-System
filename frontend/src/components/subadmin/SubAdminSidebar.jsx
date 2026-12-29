
import { NavLink } from "react-router-dom";

import {
  ChefHat,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  LogOut,
  QrCode,
  ShoppingBag,
  Star,
  Table2,
  Tags,
  Utensils,
  Users,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

const navigation = [
  {
    label: "Dashboard",
    icon: LayoutDashboard,
    to: "/subadmin/dashboard",
    end: true,
  },
  {
    label: "Table Management",
    icon: Table2,
    to: "/subadmin/tables",
  },
  {
    label: "QR Code Management",
    icon: QrCode,
    to: "/subadmin/qr-codes",
  },
  {
    label: "Order Management",
    icon: ShoppingBag,
    to: "/subadmin/orders",
  },
  {
    label: "Kitchen Display",
    icon: ChefHat,
    to: "/subadmin/kitchen",
  },
  {
    label: "Customer Management",
    icon: Users,
    to: "/subadmin/customers",
  },
  {
    label: "Employee Management",
    icon: ClipboardList,
    to: "/subadmin/employees",
  },
  {
    label: "Food Categories",
    icon: Tags,
    to: "/subadmin/food-categories",
  },
  {
    label: "Menu Items",
    icon: Utensils,
    to: "/subadmin/menu-items",
  },
  {
    label: "Additives & Extras",
    icon: ClipboardList,
    to: "/subadmin/additives",
  },
  {
    label: "Payments",
    icon: CreditCard,
    to: "/subadmin/payments",
  },
  {
    label: "Offers & Coupons",
    icon: Tags,
    to: "/subadmin/offers",
  },
  {
    label: "Customer Reviews",
    icon: Star,
    to: "/subadmin/reviews",
  },
];

export default function SubAdminSidebar({ isOpen, onClose }) {
  const { logout } = useAuth();

  return (
    <aside
      className={`dashboard-sidebar${isOpen ? " is-open" : ""}`}
      aria-label="Sub Admin navigation"
    >
      {/* Brand */}
      <NavLink
        className="dashboard-brand"
        to="/subadmin/dashboard"
        onClick={onClose}
      >
        <span className="dashboard-brand-mark">
          <Utensils size={21} />
        </span>

        <span className="dashboard-brand-copy">
          <strong>RestaurantOS</strong>
          <small>SUB ADMIN CONSOLE</small>
        </span>
      </NavLink>

      <div className="dashboard-sidebar-scroll">
        {/* Operations */}
        <p className="dashboard-nav-heading">
          OPERATIONS
        </p>

        <nav className="dashboard-nav">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end || false}
                onClick={onClose}
                className={({ isActive }) =>
                  `dashboard-nav-link${isActive ? " is-active" : ""}`
                }
              >
                <Icon size={18} strokeWidth={1.8} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Bottom */}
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
