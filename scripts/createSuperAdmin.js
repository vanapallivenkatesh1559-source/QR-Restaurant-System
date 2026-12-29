
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const SuperAdmin = require("../models/SuperAdmin");

const createSuperAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB Connected");

    const email = "admin@qrrestaurant.com";
    const password = "Admin@12345";

    const existingAdmin = await SuperAdmin.findOne({ email });

    if (existingAdmin) {
      console.log("Super Admin already exists");
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const admin = await SuperAdmin.create({
      name: "Super Admin",
      email,
      password: hashedPassword,
      role: "super_admin",
      isActive: true,
    });

    console.log("Super Admin Created Successfully");
    console.log("Name:", admin.name);
    console.log("Email:", admin.email);
    console.log("Role:", admin.role);
  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
};

createSuperAdmin();
