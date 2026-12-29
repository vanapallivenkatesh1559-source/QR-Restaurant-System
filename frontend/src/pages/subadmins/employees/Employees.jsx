
import { useEffect, useMemo, useState, useCallback } from "react";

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
  addEmployee,
  updateEmployee,
  deleteEmployee,
} from "../../services/employeeService";

import EmployeeDetailsModal from "./EmployeeDetailsModal";
import "../../styles/Employees.css";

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
  const [employees, setEmployees] = useState([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // LOAD EMPLOYEES FROM BACKEND / MONGODB
  const refreshEmployees = useCallback(async () => {
    try {
      setError("");
      const data = await getEmployees();

      setEmployees(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load employees."
      );
    }
  }, []);

  useEffect(() => {
    const loadEmployees = async () => {
      setLoading(true);
      await refreshEmployees();
      setLoading(false);
    };

    loadEmployees();
  }, [refreshEmployees]);

  // FILTER EMPLOYEES
  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();

    return employees.filter((employee) => {
      const matchesSearch =
        !query ||
        String(employee.name || "").toLowerCase().includes(query) ||
        String(employee.employeeId || employee.id || "").toLowerCase().includes(query) ||
        String(employee.phone || "").includes(query) ||
        String(employee.email || "").toLowerCase().includes(query) ||
        String(employee.role || "").toLowerCase().includes(query);

      const matchesRole =
        roleFilter === "All" || employee.role === roleFilter;

      const matchesStatus =
        statusFilter === "All" ||
        employee.status === statusFilter;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [employees, search, roleFilter, statusFilter]);

  // STATISTICS
  const activeCount = employees.filter(
    (employee) => employee.status === "Active"
  ).length;

  const inactiveCount = employees.filter(
    (employee) => employee.status === "Inactive"
  ).length;

  const roleCount = new Set(
    employees.map((employee) => employee.role).filter(Boolean)
  ).size;

  // MODALS
  const openAddModal = () => {
    setSelectedEmployee(null);
    setModalMode("add");
    setModalOpen(true);
  };

  const openEditModal = (employee) => {
    setSelectedEmployee(employee);
    setModalMode("edit");
    setModalOpen(true);
  };

  const openViewModal = (employee) => {
    setSelectedEmployee(employee);
    setModalMode("view");
    setModalOpen(true);
  };

  // SAVE EMPLOYEE TO MONGODB
  const handleSave = async (formData) => {
    try {
      setSaving(true);
      setError("");

      if (modalMode === "edit" && selectedEmployee) {
        if (!selectedEmployee._id) {
          throw new Error("MongoDB employee ID is missing.");
        }

        await updateEmployee(selectedEmployee._id, formData);
      } else {
        await addEmployee(formData);
      }

      await refreshEmployees();

      setModalOpen(false);
      setSelectedEmployee(null);
    } catch (err) {
      window.alert(
        err.response?.data?.message ||
        err.message ||
        "Unable to save employee."
      );
    } finally {
      setSaving(false);
    }
  };

  // ACTIVATE / DEACTIVATE EMPLOYEE
  const handleToggleStatus = async (employee) => {
    const nextStatus =
      employee.status === "Active" ? "Inactive" : "Active";

    const confirmed = window.confirm(
      `Are you sure you want to mark ${employee.name} as ${nextStatus}?`
    );

    if (!confirmed) return;

    try {
      if (!employee._id) {
        throw new Error("MongoDB employee ID is missing.");
      }

      await updateEmployee(employee._id, {
        status: nextStatus,
      });

      await refreshEmployees();
    } catch (err) {
      window.alert(
        err.response?.data?.message ||
        err.message ||
        "Unable to update employee status."
      );
    }
  };

  // DELETE EMPLOYEE FROM MONGODB
  const handleDelete = async (employee) => {
    const employeeId = employee.employeeId || employee.id;

    const confirmed = window.confirm(
      `Delete employee ${employee.name} (${employeeId})? This cannot be undone.`
    );

    if (!confirmed) return;

    try {
      if (!employee._id) {
        throw new Error("MongoDB employee ID is missing.");
      }

      await deleteEmployee(employee._id);

      setEmployees((previous) =>
        previous.filter((item) => item._id !== employee._id)
      );
    } catch (err) {
      window.alert(
        err.response?.data?.message ||
        err.message ||
        "Unable to delete employee."
      );
    }
  };

  // EXPORT CSV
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

  const clearFilters = () => {
    setSearch("");
    setRoleFilter("All");
    setStatusFilter("All");
  };

  return (
    <div className="employees-page">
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
            disabled={loading || employees.length === 0}
          >
            <Download size={17} />
            Export
          </button>

          <button
            className="employee-btn primary"
            onClick={openAddModal}
          >
            <Plus size={18} />
            Add Employee
          </button>
        </div>
      </div>

      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}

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
              disabled={loading}
              title="Refresh employee records"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>
        </div>

        <div className="employees-filters">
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
                  <td colSpan="6">
                    <div className="employees-empty-state">
                      <RefreshCw size={28} />
                      <h3>Loading employees...</h3>
                    </div>
                  </td>
                </tr>
              ) : filteredEmployees.length > 0 ? (
                filteredEmployees.map((employee) => (
                  <tr key={employee._id}>
                    <td>
                      <div className="employee-table-profile">
                        <div className="employee-avatar">
                          {employee.name?.charAt(0)?.toUpperCase() || "E"}
                        </div>

                        <div>
                          <strong>{employee.name}</strong>
                          <small>
                            {employee.employeeId || employee.id}
                          </small>
                        </div>
                      </div>
                    </td>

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

                    <td>
                      <span className="employee-role-badge">
                        {employee.role || "Not assigned"}
                      </span>
                    </td>

                    <td>{employee.joiningDate || "—"}</td>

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
                        {employees.length === 0
                          ? "No employees have been added to this restaurant yet."
                          : "Try changing your search or filter options."}
                      </p>

                      <button
                        className="employee-btn primary"
                        onClick={
                          employees.length === 0
                            ? openAddModal
                            : clearFilters
                        }
                      >
                        {employees.length === 0
                          ? "Add Employee"
                          : "Clear Filters"}
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <EmployeeDetailsModal
        open={modalOpen}
        mode={modalMode}
        employee={selectedEmployee}
        onClose={() => {
          if (!saving) {
            setModalOpen(false);
            setSelectedEmployee(null);
          }
        }}
        onSave={handleSave}
      />
    </div>
  );
}

function StatCard({ icon: Icon, title, value, color, description }) {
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
