
const jwt = require("jsonwebtoken");

const protectSuperAdmin = (req, res, next) => {
  try {
    // Check JWT configuration
    const secret = process.env.JWT_SECRET;

    if (!secret) {
      console.error("JWT_SECRET is missing.");

      return res.status(500).json({
        success: false,
        message: "Server authentication configuration error.",
      });
    }

    // Get Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication token required.",
      });
    }

    // Extract token
    const token = authHeader.slice(7).trim();

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication token is missing.",
      });
    }

    // Verify token
    const decoded = jwt.verify(token, secret);

    // Validate role
    if (decoded.role !== "super_admin") {
      return res.status(403).json({
        success: false,
        message: "Super Admin access only.",
      });
    }

    // Validate ID
    if (!decoded.id) {
      return res.status(401).json({
        success: false,
        message: "Invalid Super Admin token.",
      });
    }

    // Attach authenticated Super Admin
    req.admin = {
      ...decoded,
      id: String(decoded.id),
    };

    return next();
  } catch (error) {
    console.error(
      "Super Admin Authentication Error:",
      error.message
    );

    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token.",
    });
  }
};

module.exports = protectSuperAdmin;
