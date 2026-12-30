
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");

const connectDB = require("./config/db");

// ==========================================
// IMPORT ALL ROUTES
// ==========================================

const superAdminRoutes = require("./routes/superAdminRoutes");
const restaurantRoutes = require("./routes/restaurantRoutes");
const subAdminRoutes = require("./routes/subAdminRoutes");
const subAdminDashboardRoutes = require("./routes/subAdminDashboardRoutes");
const menuRoutes = require("./routes/menuRoutes");
const foodCatalogRoutes = require("./routes/foodCatalogRoutes");
const orderRoutes = require("./routes/orderRoutes");
const offerRoutes = require("./routes/offerRoutes");
const employeeRoutes = require("./routes/employeeRoutes");
const tableRoutes = require("./routes/tableRoutes");
const qrCodeRoutes = require("./routes/qrCodeRoutes");

// NEW: Customer Management
const customerRoutes = require("./routes/customerRoutes");
const reviewRoutes = require("./routes/reviewRoutes");

// ==========================================
// INITIALIZE EXPRESS APP
// ==========================================

const app = express();

// ==========================================
// REGISTER ALL ROUTES
// ==========================================

const routes = [
  {
    name: "Super Admin",
    path: "/api/super-admin",
    router: superAdminRoutes,
  },
  {
    name: "Restaurants",
    path: "/api/restaurants",
    router: restaurantRoutes,
  },
  {
    name: "Sub Admin",
    path: "/api/sub-admins",
    router: subAdminRoutes,
  },
  {
    name: "Sub Admin Dashboard",
    path: "/api/sub-admin-dashboard",
    router: subAdminDashboardRoutes,
  },
  {
    name: "Menus",
    path: "/api/menus",
    router: menuRoutes,
  },
  {
    name: "Food Catalog",
    path: "/api/menu-catalog",
    router: foodCatalogRoutes,
  },
  {
    name: "Orders",
    path: "/api/orders",
    router: orderRoutes,
  },
  {
    name: "Offers & Coupons",
    path: "/api/offers",
    router: offerRoutes,
  },
  {
    name: "Employees",
    path: "/api/employees",
    router: employeeRoutes,
  },
  {
    name: "Tables",
    path: "/api/tables",
    router: tableRoutes,
  },
  {
    name: "QR Code Management",
    path: "/api/qr-codes",
    router: qrCodeRoutes,
  },
  {
    name: "Customers",
    path: "/api/customers",
    router: customerRoutes,
  },
  {
    name: "Reviews",
    path: "/api/reviews",
    router: reviewRoutes,
  },
];

// ==========================================
// VALIDATE ROUTE IMPORTS
// ==========================================

routes.forEach((route) => {
  if (typeof route.router !== "function") {
    console.error("\n==========================================");
    console.error("INVALID EXPRESS ROUTER");
    console.error("==========================================");
    console.error("Module:", route.name);
    console.error("Path:", route.path);
    console.error("Imported value:", route.router);
    console.error("Expected: Express Router function");
    console.error("Check module.exports in the route file.");
    console.error("==========================================\n");

    throw new Error(`Invalid Express Router: ${route.name}`);
  }
});

// ==========================================
// CORS CONFIGURATION
// ==========================================

const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://qrrestaurantproject.netlify.app",
  ...(process.env.FRONTEND_URL || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

// ==========================================
// BODY PARSERS
// ==========================================

app.use(
  express.json({
    limit: "10mb",
    verify: (req, res, buffer) => {
      if (req.originalUrl === "/api/qr-codes/webhooks/razorpay") {
        req.rawBody = Buffer.from(buffer);
      }
    },
  })
);
app.use(express.urlencoded({ extended: true }));
app.use(
  "/uploads/menu-items",
  express.static(path.join(__dirname, "uploads", "menu-items"))
);

// ==========================================
// HOME ROUTE
// ==========================================

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "QR Restaurant Management Backend is Running!",
  });
});

// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Backend is healthy",
    database: "Connected",
    timestamp: new Date().toISOString(),
  });
});

// ==========================================
// REGISTER ALL API ROUTES
// ==========================================

routes.forEach((route) => {
  app.use(route.path, route.router);
});

// ==========================================
// 404 HANDLER
// ==========================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

app.use((error, req, res, next) => {
  console.error("\nAPI ERROR:", error);

  if (res.headersSent) {
    return next(error);
  }

  res.status(error.status || 500).json({
    success: false,
    message: error.message || "Internal Server Error",
  });
});

// ==========================================
// START SERVER
// ==========================================

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log("");
      console.log("==========================================");
      console.log("     QR RESTAURANT BACKEND STARTED");
      console.log("==========================================");
      console.log(` Server: http://localhost:${PORT}`);
      console.log(` Health: http://localhost:${PORT}/api/health`);
      console.log("");
      console.log(" REGISTERED API PREFIXES:");
      console.log("------------------------------------------");

      routes.forEach((route) => {
        console.log(` ${route.name}: ${route.path}`);
      });

      console.log("------------------------------------------");
      console.log(" MongoDB: Connected");
      console.log(" QR Code Management: Registered");
      console.log(" Customer Management: Registered");
      console.log(" Review Management: Registered");
      console.log("==========================================");
      console.log("");
    });
  } catch (error) {
    console.error("\n==========================================");
    console.error(" SERVER STARTUP FAILED");
    console.error("==========================================");
    console.error(error);
    process.exit(1);
  }
};

// ==========================================
// RUN SERVER
// ==========================================

startServer();

module.exports = app;
