
const mongoose = require("mongoose");

// ==========================================
// MONGODB DATABASE CONNECTION
// ==========================================

const connectDB = async () => {
  try {
    // Validate MongoDB URI
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing in .env file");
    }

    console.log("\n==========================================");
    console.log("CONNECTING TO MONGODB...");
    console.log("==========================================");

    // Connect MongoDB
    const connection = await mongoose.connect(
      process.env.MONGO_URI,
      {
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000,
      }
    );

    // Connection success
    console.log("\n==========================================");
    console.log("MONGODB CONNECTED SUCCESSFULLY");
    console.log("==========================================");
    console.log("Host:", connection.connection.host);
    console.log("Database:", connection.connection.name);
    console.log("Connection State:", connection.connection.readyState);
    console.log("==========================================\n");

    return connection;

  } catch (error) {
    console.error("\n==========================================");
    console.error("MONGODB CONNECTION FAILED");
    console.error("==========================================");
    console.error("Error:", error.message);
    console.error("==========================================\n");

    throw error;
  }
};

// ==========================================
// EXPORT DATABASE CONNECTION
// ==========================================

module.exports = connectDB;
