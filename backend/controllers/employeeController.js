
const mongoose = require("mongoose");
const Employee = require("../models/Employee");
const Restaurant = require("../models/Restaurant");

// ==================================
// HELPER: GET RESTAURANT ID
// ==================================

const getRestaurantId = (req) => {
  if (req.employeeScope === "subAdmin") {
    return req.subAdmin?.restaurantId;
  }

  return req.body?.restaurantId || req.query?.restaurantId;
};

// ==================================
// HELPER: VALIDATE RESTAURANT
// ==================================

const validateRestaurant = async (restaurantId) => {
  if (!restaurantId || !mongoose.Types.ObjectId.isValid(restaurantId)) {
    throw new Error("Valid restaurant ID is required.");
  }

  const restaurant = await Restaurant.findById(restaurantId);

  if (!restaurant) {
    throw new Error("Restaurant not found.");
  }

  return restaurant;
};

// ==================================
// HELPER: GENERATE EMPLOYEE ID
// ==================================

const generateEmployeeId = async (restaurantId) => {
  const employees = await Employee.find({
    restaurant: restaurantId,
  }).select("employeeId");

  let highest = 1000;

  employees.forEach((employee) => {
    const match = String(employee.employeeId || "").match(/^EMP-(\d+)$/);

    if (match) {
      highest = Math.max(highest, Number(match[1]));
    }
  });

  return `EMP-${highest + 1}`;
};

// ==================================
// GET ALL EMPLOYEES
// ==================================

exports.getEmployeeRestaurants = async (req, res) => {
  try {
    const [restaurants, employeeCounts] = await Promise.all([
      Restaurant.find(
        {},
        "restaurantName ownerName address.city createdAt"
      )
        .sort({ createdAt: -1 })
        .lean(),

      Employee.aggregate([
        {
          $group: {
            _id: "$restaurant",
            employeeCount: { $sum: 1 },
          },
        },
      ]),
    ]);

    const employeeCountByRestaurant = new Map(
      employeeCounts.map((entry) => [
        String(entry._id),
        entry.employeeCount,
      ])
    );

    return res.status(200).json({
      success: true,
      restaurants: restaurants.map((restaurant) => ({
        ...restaurant,
        employeeCount:
          employeeCountByRestaurant.get(String(restaurant._id)) || 0,
      })),
    });
  } catch (error) {
    console.error("Get Employee Restaurants Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch restaurants for employees.",
      error: error.message,
    });
  }
};

exports.getEmployees = async (req, res) => {
  try {
    const restaurantId = getRestaurantId(req);

    const filter = {};

    if (req.employeeScope === "subAdmin") {
      if (!restaurantId) {
        return res.status(403).json({
          success: false,
          message: "No restaurant is assigned to this Sub Admin.",
        });
      }

      filter.restaurant = restaurantId;
    } else if (restaurantId) {
      filter.restaurant = restaurantId;
    }

    const employees = await Employee.find(filter)
      .populate("restaurant", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: employees.length,
      employees,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ==================================
// GET EMPLOYEE BY ID
// ==================================

exports.getEmployeeById = async (req, res) => {
  try {
    const filter = {
      _id: req.params.id,
    };

    if (req.employeeScope === "subAdmin") {
      const restaurantId = getRestaurantId(req);

      if (!restaurantId) {
        return res.status(403).json({
          success: false,
          message: "Restaurant assignment not found.",
        });
      }

      filter.restaurant = restaurantId;
    }

    const employee = await Employee.findOne(filter)
      .populate("restaurant", "name");

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found.",
      });
    }

    res.status(200).json({
      success: true,
      employee,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ==================================
// ADD EMPLOYEE
// ==================================

exports.addEmployee = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      role,
      joiningDate,
      status,
      address,
      salary,
      notes,
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Employee name is required.",
      });
    }

    if (!role || !role.trim()) {
      return res.status(400).json({
        success: false,
        message: "Employee role is required.",
      });
    }

    const restaurantId = getRestaurantId(req);

    await validateRestaurant(restaurantId);

    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPhone = String(phone || "").trim();

    const duplicateConditions = [];

    if (cleanEmail) duplicateConditions.push({ email: cleanEmail });
    if (cleanPhone) duplicateConditions.push({ phone: cleanPhone });

    if (duplicateConditions.length) {
      const duplicate = await Employee.findOne({
        restaurant: restaurantId,
        $or: duplicateConditions,
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Employee email or phone already exists.",
        });
      }
    }

    const employeeId = await generateEmployeeId(restaurantId);

    const employee = await Employee.create({
      employeeId,
      name: name.trim(),
      email: cleanEmail,
      phone: cleanPhone,
      role: role.trim(),
      joiningDate: joiningDate || Date.now(),
      status: status || "Active",
      address: address || "",
      salary: Number(salary) || 0,
      notes: notes || "",
      restaurant: restaurantId,
      createdBy:
        req.employeeScope === "subAdmin"
          ? req.subAdmin?._id
          : null,
    });

    res.status(201).json({
      success: true,
      message: "Employee added successfully.",
      employee,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.code === 11000
        ? "Duplicate employee record."
        : error.message,
    });
  }
};

// ==================================
// UPDATE EMPLOYEE
// ==================================

exports.updateEmployee = async (req, res) => {
  try {
    const filter = {
      _id: req.params.id,
    };

    if (req.employeeScope === "subAdmin") {
      const restaurantId = getRestaurantId(req);

      if (!restaurantId) {
        return res.status(403).json({
          success: false,
          message: "Restaurant assignment not found.",
        });
      }

      filter.restaurant = restaurantId;
    }

    const employee = await Employee.findOne(filter);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found.",
      });
    }

    const allowedFields = [
      "name",
      "email",
      "phone",
      "role",
      "joiningDate",
      "status",
      "address",
      "salary",
      "notes",
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        employee[field] = req.body[field];
      }
    });

    employee.email = String(employee.email || "").trim().toLowerCase();
    employee.phone = String(employee.phone || "").trim();

    if (!employee.name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Employee name is required.",
      });
    }

    const duplicateConditions = [];

    if (employee.email) duplicateConditions.push({ email: employee.email });
    if (employee.phone) duplicateConditions.push({ phone: employee.phone });

    if (duplicateConditions.length) {
      const duplicate = await Employee.findOne({
        _id: { $ne: employee._id },
        restaurant: employee.restaurant,
        $or: duplicateConditions,
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Another employee already uses this email or phone.",
        });
      }
    }

    await employee.save();

    res.status(200).json({
      success: true,
      message: "Employee updated successfully.",
      employee,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.code === 11000
        ? "Duplicate employee record."
        : error.message,
    });
  }
};

// ==================================
// DELETE EMPLOYEE
// ==================================

exports.deleteEmployee = async (req, res) => {
  try {
    const filter = {
      _id: req.params.id,
    };

    if (req.employeeScope === "subAdmin") {
      const restaurantId = getRestaurantId(req);

      if (!restaurantId) {
        return res.status(403).json({
          success: false,
          message: "Restaurant assignment not found.",
        });
      }

      filter.restaurant = restaurantId;
    }

    const employee = await Employee.findOneAndDelete(filter);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Employee deleted successfully.",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ==================================
// IMPORT EXISTING EMPLOYEES
// ==================================

exports.importEmployees = async (req, res) => {
  try {
    const { employees } = req.body;

    if (!Array.isArray(employees) || employees.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No employees provided for import.",
      });
    }

    const restaurantId = getRestaurantId(req);

    await validateRestaurant(restaurantId);

    const existingCount = await Employee.countDocuments({
      restaurant: restaurantId,
    });

    if (existingCount > 0) {
      return res.status(409).json({
        success: false,
        message: "Employees already exist. Import cancelled.",
      });
    }

    let nextNumber = 1000;
    const imported = [];

    for (const item of employees) {
      if (!item.name?.trim() || !item.role?.trim()) continue;

      const employeeIdMatch = String(item.id || "").match(/^EMP-(\d+)$/);

      let employeeId;

      if (employeeIdMatch) {
        employeeId = item.id;
        nextNumber = Math.max(nextNumber, Number(employeeIdMatch[1]));
      } else {
        employeeId = `EMP-${++nextNumber}`;
      }

      const email = String(item.email || "").trim().toLowerCase();
      const phone = String(item.phone || "").trim();

      const duplicateConditions = [];

      if (email) duplicateConditions.push({ email });
      if (phone) duplicateConditions.push({ phone });

      if (duplicateConditions.length) {
        const duplicate = await Employee.findOne({
          restaurant: restaurantId,
          $or: duplicateConditions,
        });

        if (duplicate) continue;
      }

      const employee = await Employee.create({
        employeeId,
        name: item.name.trim(),
        email,
        phone,
        role: item.role.trim(),
        joiningDate: item.joiningDate || Date.now(),
        status: item.status === "Inactive" ? "Inactive" : "Active",
        address: item.address || "",
        salary: Number(item.salary) || 0,
        notes: item.notes || "",
        restaurant: restaurantId,
        createdBy:
          req.employeeScope === "subAdmin"
            ? req.subAdmin?._id
            : null,
      });

      imported.push(employee);
    }

    res.status(201).json({
      success: true,
      message: `${imported.length} employees imported successfully.`,
      count: imported.length,
      employees: imported,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.code === 11000
        ? "Duplicate employee data detected."
        : error.message,
    });
  }
};
