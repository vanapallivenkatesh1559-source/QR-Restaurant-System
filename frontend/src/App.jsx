
import { lazy, Suspense } from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import ProtectedRoute from "./components/common/ProtectedRoute";

import SuperAdminLayout from "./layouts/SuperAdminLayout";
import SubAdminLayout from "./layouts/SubAdminLayout";

import Login from "./pages/auth/Login";

// ==================================
// SUB ADMIN MANAGEMENT
// ==================================

import SubAdmins from "./pages/subadmins/SubAdmins";
import CreateSubAdmin from "./pages/subadmins/CreateSubAdmin";

// ==================================
// SUPER ADMIN TABLES
// ==================================

import Tables from "./pages/superadmin/tables/Tables";

// ==================================
// CUSTOMER QR WEBSITE
// ==================================

const CustomerMenu = lazy(
  () => import("./pages/customers/CustomerMenu")
);

const Checkout = lazy(
  () => import("./pages/customers/Checkout")
);

const OrderSuccess = lazy(
  () => import("./pages/customers/OrderSuccess")
);

// ==================================
// DASHBOARDS
// ==================================

const SuperAdminDashboard = lazy(
  () => import("./pages/superadmin/SuperAdminDashboard")
);

const SubAdminDashboard = lazy(
  () => import("./pages/subadmin/SubAdminDashboard")
);

// ==================================
// TABLE MANAGEMENT
// ==================================

const SubAdminTables = lazy(
  () => import("./pages/superadmin/tables/Tables")
);

// ==================================
// EMPLOYEE MANAGEMENT
// ==================================

const Employees = lazy(
  () => import("./pages/superadmin/employees/Employees")
);

const SubAdminEmployees = lazy(
  () => import("./pages/superadmin/employees/Employees")
);

// ==================================
// CUSTOMER MANAGEMENT
// ==================================

const CustomersPage = lazy(
  () => import("./pages/customers/Customers")
);

// ==================================
// KITCHEN DISPLAY
// ==================================

const KitchenDisplay = lazy(
  () => import("./pages/superadmin/kitchen/KitchenDisplay")
);

const SubAdminKitchenDisplay = lazy(
  () => import("./pages/subadmin/kitchen/KitchenDisplay")
);

// ==================================
// QR CODE MANAGEMENT
// ==================================

const QRCodeManagement = lazy(
  () => import("./pages/qrcodes/QRCodeManagement")
);

const SubAdminQRCodeManagement = lazy(
  () => import("./pages/subadmin/qrcodes/QRCodeManagement")
);

// ==================================
// ORDER MANAGEMENT
// ==================================

const OrderManagement = lazy(
  () => import("./pages/superadmin/orders/OrderManagement")
);

const SubAdminOrderManagement = lazy(
  () => import("./pages/subadmin/orders/OrderManagement")
);

// ==================================
// PAYMENTS
// ==================================

const Payments = lazy(
  () => import("./pages/superadmin/Payments/Payments")
);

const SubAdminPayments = lazy(
  () => import("./pages/subadmin/payments/Payments")
);

// ==================================
// OFFERS & COUPONS
// ==================================

const Offers = lazy(
  () => import("./pages/offers/Offers")
);

// ==================================
// CUSTOMER REVIEWS
// ==================================

const Reviews = lazy(
  () => import("./pages/superadmin/reviews/Reviews")
);

// ==================================
// SYSTEM SETTINGS
// ==================================

const SystemSettings = lazy(
  () => import("./pages/superadmin/settings/SystemSettings")
);

// ==================================
// FOOD MENU MANAGEMENT
// ==================================

const FoodCategories = lazy(
  () => import("./pages/superadmin/foodMenu/FoodCategories")
);

const SubAdminFoodCategories = lazy(
  () => import("./pages/subadmin/foodMenu/FoodCategories")
);

const MenuItems = lazy(
  () => import("./pages/superadmin/foodMenu/MenuItems")
);

const Additives = lazy(
  () => import("./pages/superadmin/foodMenu/Additives")
);

const SubAdminAdditives = lazy(
  () => import("./pages/subadmin/foodMenu/Additives")
);

const Extras = lazy(
  () => import("./pages/superadmin/foodMenu/Extras")
);

const Variants = lazy(
  () => import("./pages/superadmin/foodMenu/Variants")
);

// ==================================
// LOADING COMPONENT
// ==================================

function Loading({ children = "Loading page..." }) {
  return (
    <div className="loading-screen">
      {children}
    </div>
  );
}

function Page({ children, loading }) {
  return (
    <Suspense fallback={<Loading>{loading}</Loading>}>
      {children}
    </Suspense>
  );
}

// ==================================
// MAIN APP
// ==================================

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* PUBLIC ROUTES */}

        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />

        <Route
          path="/login"
          element={<Login />}
        />

        {/* CUSTOMER QR WEBSITE */}

        <Route
          path="/menu"
          element={
            <Page loading="Loading Restaurant Menu...">
              <CustomerMenu />
            </Page>
          }
        />

        <Route
          path="/checkout"
          element={
            <Page loading="Loading Checkout...">
              <Checkout />
            </Page>
          }
        />

        <Route
          path="/order-success"
          element={
            <Page loading="Loading Order Confirmation...">
              <OrderSuccess />
            </Page>
          }
        />

        {/* SUPER ADMIN ROUTES */}

        <Route
          element={
            <ProtectedRoute allowedRoles={["super_admin"]} />
          }
        >
          <Route
            path="/superadmin"
            element={<SuperAdminLayout />}
          >
            <Route
              index
              element={<Navigate to="dashboard" replace />}
            />

            <Route
              path="dashboard"
              element={
                <Page loading="Loading Dashboard...">
                  <SuperAdminDashboard />
                </Page>
              }
            />

            <Route
              path="subadmins"
              element={<SubAdmins />}
            />

            <Route
              path="subadmins/create"
              element={<CreateSubAdmin />}
            />

            <Route
              path="tables"
              element={<Tables />}
            />

            <Route
              path="qr-codes"
              element={
                <Page loading="Loading QR Code Management...">
                  <QRCodeManagement />
                </Page>
              }
            />

            <Route
              path="orders"
              element={
                <Page loading="Loading Order Management...">
                  <OrderManagement />
                </Page>
              }
            />

            <Route
              path="kitchen"
              element={
                <Page loading="Loading Kitchen Display...">
                  <KitchenDisplay />
                </Page>
              }
            />

            <Route
              path="customers"
              element={
                <Page loading="Loading Customers...">
                  <CustomersPage />
                </Page>
              }
            />

            <Route
              path="employees"
              element={
                <Page loading="Loading Employees...">
                  <Employees />
                </Page>
              }
            />

            <Route
              path="food-categories"
              element={
                <Page loading="Loading Food Categories...">
                  <FoodCategories />
                </Page>
              }
            />

            <Route
              path="menu-items"
              element={
                <Page loading="Loading Menu Items...">
                  <MenuItems />
                </Page>
              }
            />

            <Route
              path="additives"
              element={
                <Page loading="Loading Additives...">
                  <Additives />
                </Page>
              }
            />

            <Route
              path="extras"
              element={
                <Page loading="Loading Extras...">
                  <Extras />
                </Page>
              }
            />

            <Route
              path="variants"
              element={
                <Page loading="Loading Variants...">
                  <Variants />
                </Page>
              }
            />

            <Route
              path="payments"
              element={
                <Page loading="Loading Payments...">
                  <Payments />
                </Page>
              }
            />

            <Route
              path="offers"
              element={
                <Page loading="Loading Offers...">
                  <Offers />
                </Page>
              }
            />

            <Route
              path="reviews"
              element={
                <Page loading="Loading Customer Reviews...">
                  <Reviews />
                </Page>
              }
            />

            <Route
              path="settings"
              element={
                <Page loading="Loading System Settings...">
                  <SystemSettings />
                </Page>
              }
            />
          </Route>
        </Route>

        {/* SUB ADMIN ROUTES */}

        <Route
          element={
            <ProtectedRoute allowedRoles={["sub_admin"]} />
          }
        >
          <Route
            path="/subadmin"
            element={<SubAdminLayout />}
          >
            <Route
              index
              element={<Navigate to="dashboard" replace />}
            />

            <Route
              path="dashboard"
              element={
                <Page loading="Loading Dashboard...">
                  <SubAdminDashboard />
                </Page>
              }
            />

            <Route
              path="tables"
              element={
                <Page loading="Loading Tables...">
                  <SubAdminTables />
                </Page>
              }
            />

            <Route
              path="qr-codes"
              element={
                <Page loading="Loading QR Code Management...">
                  <SubAdminQRCodeManagement />
                </Page>
              }
            />

            <Route
              path="orders"
              element={
                <Page loading="Loading Orders...">
                  <SubAdminOrderManagement />
                </Page>
              }
            />

            <Route
              path="kitchen"
              element={
                <Page loading="Loading Kitchen Display...">
                  <SubAdminKitchenDisplay />
                </Page>
              }
            />

            <Route
              path="employees"
              element={
                <Page loading="Loading Employees...">
                  <SubAdminEmployees />
                </Page>
              }
            />

            <Route
              path="customers"
              element={
                <Page loading="Loading Customers...">
                  <CustomersPage />
                </Page>
              }
            />

            <Route
              path="food-categories"
              element={
                <Page loading="Loading Food Categories...">
                  <SubAdminFoodCategories />
                </Page>
              }
            />

            <Route
              path="menu-items"
              element={
                <Page loading="Loading Menu Items...">
                  <MenuItems />
                </Page>
              }
            />

            <Route
              path="additives"
              element={
                <Page loading="Loading Additives...">
                  <SubAdminAdditives />
                </Page>
              }
            />

            <Route
              path="extras"
              element={
                <Page loading="Loading Extras...">
                  <Extras />
                </Page>
              }
            />

            <Route
              path="variants"
              element={
                <Page loading="Loading Variants...">
                  <Variants />
                </Page>
              }
            />

            <Route
              path="payments"
              element={
                <Page loading="Loading Payments...">
                  <SubAdminPayments />
                </Page>
              }
            />

            <Route
              path="offers"
              element={
                <Page loading="Loading Offers...">
                  <Offers />
                </Page>
              }
            />

            <Route
              path="reviews"
              element={
                <Page loading="Loading Customer Reviews...">
                  <Reviews />
                </Page>
              }
            />
          </Route>
        </Route>

        {/* UNAUTHORIZED PAGE */}

        <Route
          path="/unauthorized"
          element={
            <div className="unauthorized">
              <h1>403 - Access Denied</h1>
              <p>
                You do not have permission to access this page.
              </p>
            </div>
          }
        />

        {/* FALLBACK ROUTE */}

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
