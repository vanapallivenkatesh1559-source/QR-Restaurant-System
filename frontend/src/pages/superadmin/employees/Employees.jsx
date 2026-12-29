
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Users,
  UserCheck,
  UserX,
  Briefcase,
  Search,
  Plus,
  Eye,
  Pencil,
  Trash2,
  RefreshCw,
  Filter,
  Phone,
  Mail,
  Download,
} from "lucide-react";

import {
  getEmployees,
  getEmployeeRestaurants,
  addEmployee,
  updateEmployee,
  deleteEmployee,
} from "../../../services/employeeService";
import { useAuth } from "../../../context/AuthContext";

import EmployeeDetailsModal from "./EmployeeDetailsModal";
import "../../../styles/Employees.css";

const EMPLOYEE_ROLES = [
  "Restaurant Manager",
  "Branch Manager",
  "Cashier",
  "Waiter",
  "Chef",
  "Kitchen Staff",
  "Delivery Staff",
];

export default function Employees() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "super_admin";
  const [employees, setEmployees] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState("");
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  const loadEmployees = useCallback(async () => {
    if (isSuperAdmin && !selectedRestaurantId) {
      setEmployees([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setPageError("");

    try {
      const data = await getEmployees(
        isSuperAdmin ? selectedRestaurantId : ""
      );
      setEmployees(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Employee loading error:", error);
      setEmployees([]);
      setPageError(error.message || "Unable to load employees.");
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin, selectedRestaurantId]);

  useEffect(() => {
    if (!isSuperAdmin) return undefined;

    let isMounted = true;

    const loadRestaurantList = async () => {
      try {
        const data = await getEmployeeRestaurants();

        if (!isMounted) return;

        const restaurantList = Array.isArray(data) ? data : [];
        setRestaurants(restaurantList);
        setSelectedRestaurantId((currentId) => {
          const currentRestaurant = restaurantList.find(
            (restaurant) =>
              String(restaurant._id || restaurant.id) ===
              String(currentId)
          );

          if (currentRestaurant) return currentId;

          const restaurantWithEmployees =
            restaurantList.find(
              (restaurant) =>
                Number(restaurant.employeeCount) > 0
            ) || restaurantList[0];

          return String(
            restaurantWithEmployees?._id ||
              restaurantWithEmployees?.id ||
              ""
          );
        });
      } catch (error) {
        if (isMounted) {
          setPageError(
            error.message || "Unable to load restaurants."
          );
        }
      }
    };

    loadRestaurantList();

    return () => {
      isMounted = false;
    };
  }, [isSuperAdmin]);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  // Filter employees
  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();

    return employees.filter((employee) => {
      const matchesSearch =
        !query ||
        String(employee.name || "").toLowerCase().includes(query) ||
        String(employee.employeeId || employee.id || "")
          .toLowerCase()
          .includes(query) ||
        String(employee.phone || "").includes(query) ||
        String(employee.email || "").toLowerCase().includes(query) ||
        String(employee.role || "").toLowerCase().includes(query);

      const matchesRole =
        roleFilter === "All" || employee.role === roleFilter;

      const matchesStatus =
        statusFilter === "All" || employee.status === statusFilter;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [employees, search, roleFilter, statusFilter]);

  // Employee statistics
  const activeCount = employees.filter(
    (employee) => employee.status === "Active"
  ).length;

  const inactiveCount = employees.filter(
    (employee) => employee.status === "Inactive"
  ).length;

  const roleCount = new Set(
    employees.map((employee) => employee.role).filter(Boolean)
  ).size;

  // Refresh
  const refreshEmployees = () => loadEmployees();

  // Open Add Modal
  const openAddModal = () => {
    setSelectedEmployee(null);
    setModalMode("add");
    setModalOpen(true);
  };

  // Open Edit Modal
  const openEditModal = (employee) => {
    setSelectedEmployee(employee);
    setModalMode("edit");
    setModalOpen(true);
  };

  // Open View Modal
  const openViewModal = (employee) => {
    setSelectedEmployee(employee);
    setModalMode("view");
    setModalOpen(true);
  };

  // Save Employee
  const handleSave = async (formData) => {
    try {
      if (modalMode === "edit" && selectedEmployee) {
        await updateEmployee(
          selectedEmployee.id,
          formData,
          isSuperAdmin ? selectedRestaurantId : ""
        );
      } else {
        await addEmployee(
          formData,
          isSuperAdmin ? selectedRestaurantId : ""
        );
      }

      await loadEmployees();
      setModalOpen(false);
      setSelectedEmployee(null);
    } catch (error) {
      window.alert(error.message || "Unable to save employee.");
    }
  };

  // Activate / Deactivate Employee
  const handleToggleStatus = async (employee) => {
    const nextStatus =
      employee.status === "Active" ? "Inactive" : "Active";

    const confirmed = window.confirm(
      `Are you sure you want to mark ${employee.name} as ${nextStatus}?`
    );

    if (!confirmed) return;

    try {
      await updateEmployee(
        employee.id,
        { status: nextStatus },
        isSuperAdmin ? selectedRestaurantId : ""
      );
      await loadEmployees();
    } catch (error) {
      window.alert(error.message || "Unable to update employee status.");
    }
  };

  // Delete Employee
  const handleDelete = async (employee) => {
    const confirmed = window.confirm(
      `Delete employee ${employee.name} (${employee.employeeId || employee.id})? This cannot be undone.`
    );

    if (!confirmed) return;

    try {
      await deleteEmployee(
        employee.id,
        isSuperAdmin ? selectedRestaurantId : ""
      );
      await loadEmployees();
    } catch (error) {
      window.alert(error.message || "Unable to delete employee.");
    }
  };

  // Export CSV
  const exportCSV = () => {
    if (filteredEmployees.length === 0) {
      window.alert("No employee records available to export.");
      return;
    }

    const headers = [
      "Employee ID",
      "Name",
      "Email",
      "Phone",
      "Role",
      "Joining Date",
      "Status",
      "Monthly Salary",
      "Address",
    ];

    const escapeCSV = (value) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const rows = filteredEmployees.map((employee) => [
      employee.employeeId || employee.id,
      employee.name,
      employee.email,
      employee.phone,
      employee.role,
      employee.joiningDate,
      employee.status,
      employee.salary,
      employee.address,
    ]);

    const csv = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(",")),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "employee-management.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  // Clear Filters
  const clearFilters = () => {
    setSearch("");
    setRoleFilter("All");
    setStatusFilter("All");
  };

  return (
    <div className="employees-page">
      {/* Page Header */}
      <div className="employees-page-header">
        <div>
          <h1>Employee Management</h1>
          <p>
            Manage your restaurant employees, roles and staff information.
          </p>
        </div>

        <div className="employees-header-actions">
          <button
            className="employee-btn secondary"
            onClick={exportCSV}
          >
            <Download size={17} />
            Export
          </button>

          <button
            className="employee-btn primary"
            onClick={openAddModal}
            disabled={isSuperAdmin && !selectedRestaurantId}
          >
            <Plus size={18} />
            Add Employee
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="employee-stats-grid">
        <StatCard
          icon={Users}
          title="Total Employees"
          value={employees.length}
          color="blue"
          description="All registered employees"
        />

        <StatCard
          icon={UserCheck}
          title="Active Employees"
          value={activeCount}
          color="green"
          description="Currently active"
        />

        <StatCard
          icon={UserX}
          title="Inactive Employees"
          value={inactiveCount}
          color="orange"
          description="Currently inactive"
        />

        <StatCard
          icon={Briefcase}
          title="Employee Roles"
          value={roleCount}
          color="purple"
          description="Different roles assigned"
        />
      </div>

      {pageError && (
        <p role="alert" style={{ color: "#b42318" }}>
          {pageError}
        </p>
      )}

      {/* Employee Content */}
      <div className="employees-content-card">
        <div className="employees-toolbar">
          <div>
            <h2>All Employees</h2>

            <p>
              Showing {filteredEmployees.length} of {employees.length} employees
            </p>
          </div>

          <div className="employees-toolbar-actions">
            <button
              className="employee-btn secondary small"
              onClick={refreshEmployees}
              title="Refresh employee records"
              disabled={loading}
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="employees-filters">
          {isSuperAdmin && (
            <select
              aria-label="Select restaurant"
              value={selectedRestaurantId}
              onChange={(event) =>
                setSelectedRestaurantId(event.target.value)
              }
              disabled={restaurants.length === 0}
            >
              <option value="">
                {restaurants.length
                  ? "Select Restaurant"
                  : "No restaurants available"}
              </option>
              {restaurants.map((restaurant) => (
                <option
                  key={restaurant._id || restaurant.id}
                  value={restaurant._id || restaurant.id}
                >
                  {restaurant.restaurantName || restaurant.name} — {restaurant.employeeCount || 0} employees — {String(restaurant._id || restaurant.id).slice(-6)}
                </option>
              ))}
            </select>
          )}

          <div className="employee-search-box">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search name, employee ID, phone or email..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
          >
            <option value="All">All Roles</option>

            {EMPLOYEE_ROLES.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>

          <button
            className="employee-clear-filter"
            onClick={clearFilters}
            title="Clear filters"
          >
            <Filter size={16} />
            Clear
          </button>
        </div>

        {/* Employee Table */}
        <div className="employees-table-wrapper">
          <table className="employees-table">
            <thead>
              <tr>
                <th>EMPLOYEE</th>
                <th>CONTACT</th>
                <th>ROLE</th>
                <th>JOINING DATE</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6">Loading employees...</td>
                </tr>
              ) : filteredEmployees.length > 0 ? (
                filteredEmployees.map((employee) => (
                  <tr key={employee.id}>
                    {/* Employee */}
                    <td>
                      <div className="employee-table-profile">
                        <div className="employee-avatar">
                          {employee.name?.charAt(0)?.toUpperCase() || "E"}
                        </div>

                        <div>
                          <strong>{employee.name}</strong>
                          <small>{employee.employeeId || employee.id}</small>
                        </div>
                      </div>
                    </td>

                    {/* Contact */}
                    <td>
                      <div className="employee-contact">
                        <span>
                          <Mail size={14} />
                          {employee.email || "—"}
                        </span>

                        <span>
                          <Phone size={14} />
                          {employee.phone || "—"}
                        </span>
                      </div>
                    </td>

                    {/* Role */}
                    <td>
                      <span className="employee-role-badge">
                        {employee.role || "Not assigned"}
                      </span>
                    </td>

                    {/* Joining Date */}
                    <td>{employee.joiningDate || "—"}</td>

                    {/* Status */}
                    <td>
                      <span
                        className={`employee-status ${
                          employee.status === "Active"
                            ? "active"
                            : "inactive"
                        }`}
                      >
                        <span />
                        {employee.status || "Inactive"}
                      </span>
                    </td>

                    {/* Actions */}
                    <td>
                      <div className="employee-actions">
                        <button
                          title="View employee"
                          onClick={() => openViewModal(employee)}
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          title="Edit employee"
                          onClick={() => openEditModal(employee)}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          title={
                            employee.status === "Active"
                              ? "Deactivate employee"
                              : "Activate employee"
                          }
                          onClick={() => handleToggleStatus(employee)}
                        >
                          {employee.status === "Active" ? (
                            <UserX size={16} />
                          ) : (
                            <UserCheck size={16} />
                          )}
                        </button>

                        <button
                          className="delete"
                          title="Delete employee"
                          onClick={() => handleDelete(employee)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6">
                    <div className="employees-empty-state">
                      <Users size={36} />

                      <h3>No employees found</h3>

                      <p>
                        Try changing your search or filter options.
                      </p>

                      <button
                        className="employee-btn primary"
                        onClick={clearFilters}
                      >
                        Clear Filters
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Employee Modal */}
      <EmployeeDetailsModal
        open={modalOpen}
        mode={modalMode}
        employee={selectedEmployee}
        onClose={() => {
          setModalOpen(false);
          setSelectedEmployee(null);
        }}
        onSave={handleSave}
      />
    </div>
  );
}

// Statistics Card
function StatCard({
  icon: Icon,
  title,
  value,
  color,
  description,
}) {
  return (
    <div className="employee-stat-card">
      <div className={`employee-stat-icon ${color}`}>
        <Icon size={21} />
      </div>

      <div className="employee-stat-info">
        <span>{title}</span>
        <h2>{value}</h2>
        <small>{description}</small>
      </div>
    </div>
  );
}
