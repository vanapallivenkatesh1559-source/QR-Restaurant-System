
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
const customerRoutes = require("./routes/customerRoutes");
const reviewRoutes = require("./routes/reviewRoutes");

// ==========================================
// INITIALIZE EXPRESS
// ==========================================

const app = express();

app.set("trust proxy", 1);

// ==========================================
// CORS CONFIGURATION
// ==========================================

const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://qrrestaurantproject.netlify.app",

  ...(process.env.FRONTEND_URL || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean),
];

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests without Origin (health checks, server requests)
    if (!origin) {
      return callback(null, true);
    }

    const normalizedOrigin = origin.replace(/\/+$/, "");

    // Allow registered origins
    if (allowedOrigins.includes(normalizedOrigin)) {
      return callback(null, true);
    }

    // Allow Netlify deploy previews for this project only
    if (
      normalizedOrigin.endsWith(
        "--qrrestaurantproject.netlify.app"
      )
    ) {
      return callback(null, true);
    }

    console.warn("CORS blocked origin:", normalizedOrigin);

    return callback(
      new Error("Origin not allowed by CORS")
    );
  },

  methods: [
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
    "OPTIONS",
  ],

  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "Accept",
  ],

  credentials: true,

  optionsSuccessStatus: 204,

  maxAge: 86400,
};

// Register CORS before API routes
app.use(cors(corsOptions));

// ==========================================
// REQUEST LOGGING
// ==========================================

app.use((req, res, next) => {
  console.log(
    `[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`
  );

  next();
});

// ==========================================
// BODY PARSERS
// ==========================================

app.use(
  express.json({
    limit: "10mb",

    verify: (req, res, buffer) => {
      if (
        req.originalUrl ===
        "/api/qr-codes/webhooks/razorpay"
      ) {
        req.rawBody = Buffer.from(buffer);
      }
    },
  })
);

app.use(express.urlencoded({ extended: true }));

// ==========================================
// STATIC FILES
// ==========================================

app.use(
  "/uploads/menu-items",
  express.static(
    path.join(__dirname, "uploads", "menu-items")
  )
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
// API ROUTES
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
    name: "QR Codes",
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

// Validate and register routers
routes.forEach(({ name, path: routePath, router }) => {
  if (typeof router !== "function") {
    throw new Error(`Invalid Express router: ${name}`);
  }

  app.use(routePath, router);

  console.log(`Registered: ${name} -> ${routePath}`);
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
  console.error("API ERROR:", error.message);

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

    app.listen(PORT, "0.0.0.0", () => {
      console.log("======================================");
      console.log("QR RESTAURANT BACKEND STARTED");
      console.log("======================================");
      console.log(`Port: ${PORT}`);
      console.log(`Health: /api/health`);
      console.log("Allowed origins:");
      allowedOrigins.forEach((origin) => {
        console.log(` - ${origin}`);
      });
      console.log("======================================");
    });

  } catch (error) {
    console.error("SERVER STARTUP FAILED:", error);
    process.exit(1);
  }
};

startServer();

module.exports = app;
