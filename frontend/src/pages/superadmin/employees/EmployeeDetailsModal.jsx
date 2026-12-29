
import { useEffect, useState } from "react";

import {
  X,
  User,
  Mail,
  Phone,
  Briefcase,
  CalendarDays,
  MapPin,
  IndianRupee,
  FileText,
} from "lucide-react";

const initialForm = {
  name: "",
  email: "",
  phone: "",
  role: "Waiter",
  joiningDate: new Date().toISOString().slice(0, 10),
  status: "Active",
  address: "",
  salary: "",
  notes: "",
};

const roles = [
  "Restaurant Manager",
  "Branch Manager",
  "Cashier",
  "Waiter",
  "Chef",
  "Kitchen Staff",
  "Delivery Staff",
];

function Detail({ icon: Icon, label, value }) {
  return (
    <div className="employee-detail-item">
      <span className="employee-detail-icon">
        <Icon size={17} />
      </span>

      <div>
        <small>{label}</small>
        <p>{value || "Not provided"}</p>
      </div>
    </div>
  );
}

export default function EmployeeDetailsModal({
  open,
  mode,
  employee,
  onClose,
  onSave,
}) {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!open) return;

    if (mode === "edit" && employee) {
      setForm({
        ...initialForm,
        ...employee,
        salary: employee.salary ?? "",
      });
    } else {
      setForm({
        ...initialForm,
        joiningDate: new Date().toISOString().slice(0, 10),
      });
    }

    setErrors({});
  }, [open, mode, employee]);

  if (!open) return null;

  const isView = mode === "view";
  const isEdit = mode === "edit";

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));
  };

  const validate = () => {
    const newErrors = {};

    if (!form.name.trim()) {
      newErrors.name = "Employee name is required.";
    }

    if (!form.email.trim()) {
      newErrors.email = "Email is required.";
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)
    ) {
      newErrors.email = "Enter a valid email address.";
    }

    if (!/^\d{10}$/.test(form.phone)) {
      newErrors.phone = "Enter a valid 10-digit phone number.";
    }

    if (!form.role) {
      newErrors.role = "Select an employee role.";
    }

    if (!form.joiningDate) {
      newErrors.joiningDate = "Select joining date.";
    }

    if (
      form.salary !== "" &&
      (!Number.isFinite(Number(form.salary)) ||
        Number(form.salary) < 0)
    ) {
      newErrors.salary = "Enter a valid salary.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!validate()) return;

    onSave({
      ...form,
      salary: Number(form.salary) || 0,
    });
  };

  const renderField = (
    label,
    name,
    Icon,
    type = "text",
    options = null
  ) => (
    <div className="employee-form-field" key={name}>
      <label htmlFor={name}>{label}</label>

      <div className="employee-input-wrap">
        {Icon && <Icon size={17} />}

        {options ? (
          <select
            id={name}
            name={name}
            value={form[name]}
            onChange={handleChange}
            disabled={isView}
          >
            <option value="">Select {label}</option>

            {options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        ) : (
          <input
            id={name}
            name={name}
            type={type}
            value={form[name] ?? ""}
            onChange={handleChange}
            disabled={isView}
            min={type === "number" ? "0" : undefined}
          />
        )}
      </div>

      {errors[name] && (
        <small className="employee-field-error">
          {errors[name]}
        </small>
      )}
    </div>
  );

  return (
    <div
      className="employee-modal-overlay"
      onMouseDown={onClose}
    >
      <div
        className="employee-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="employee-modal-header">
          <div>
            <h2>
              {isView
                ? "Employee Details"
                : isEdit
                ? "Edit Employee"
                : "Add New Employee"}
            </h2>

            <p>
              {isView
                ? "View employee information and work details."
                : "Enter the employee information below."}
            </p>
          </div>

          <button
            type="button"
            className="employee-icon-button"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {isView ? (
          <div className="employee-details-content">
            <div className="employee-profile-heading">
              <div className="employee-avatar large">
                {employee?.name?.charAt(0)?.toUpperCase() || "E"}
              </div>

              <div>
                <h3>{employee?.name}</h3>
                <p>{employee?.employeeId || employee?.id || "Employee"}</p>

                <span
                  className={`employee-status ${
                    employee?.status === "Active"
                      ? "active"
                      : "inactive"
                  }`}
                >
                  {employee?.status}
                </span>
              </div>
            </div>

            <div className="employee-details-grid">
              <Detail
                icon={Mail}
                label="Email"
                value={employee?.email}
              />

              <Detail
                icon={Phone}
                label="Phone"
                value={employee?.phone}
              />

              <Detail
                icon={Briefcase}
                label="Role"
                value={employee?.role}
              />

              <Detail
                icon={CalendarDays}
                label="Joining Date"
                value={employee?.joiningDate}
              />

              <Detail
                icon={IndianRupee}
                label="Monthly Salary"
                value={`₹${Number(
                  employee?.salary || 0
                ).toLocaleString("en-IN")}`}
              />

              <Detail
                icon={MapPin}
                label="Address"
                value={employee?.address}
              />
            </div>

            <div className="employee-notes">
              <h4>
                <FileText size={16} />
                Notes
              </h4>

              <p>
                {employee?.notes || "No additional notes."}
              </p>
            </div>

            <div className="employee-modal-footer">
              <button
                className="employee-btn secondary"
                onClick={onClose}
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="employee-form-body">
              <h3 className="employee-form-section-title">
                Personal Information
              </h3>

              <div className="employee-form-grid">
                {renderField("Full Name", "name", User)}

                {renderField(
                  "Email Address",
                  "email",
                  Mail,
                  "email"
                )}

                {renderField(
                  "Phone Number",
                  "phone",
                  Phone
                )}

                {renderField(
                  "Joining Date",
                  "joiningDate",
                  CalendarDays,
                  "date"
                )}

                {renderField(
                  "Address",
                  "address",
                  MapPin
                )}

                {renderField(
                  "Monthly Salary (₹)",
                  "salary",
                  IndianRupee,
                  "number"
                )}
              </div>

              <h3 className="employee-form-section-title">
                Work Information
              </h3>

              <div className="employee-form-grid">
                {renderField(
                  "Employee Role",
                  "role",
                  Briefcase,
                  "text",
                  roles
                )}

                {renderField(
                  "Status",
                  "status",
                  null,
                  "text",
                  ["Active", "Inactive"]
                )}
              </div>

              <div className="employee-form-field full">
                <label htmlFor="notes">
                  Additional Notes
                </label>

                <textarea
                  id="notes"
                  name="notes"
                  rows="3"
                  value={form.notes}
                  onChange={handleChange}
                  placeholder="Enter additional information..."
                />
              </div>
            </div>

            <div className="employee-modal-footer">
              <button
                type="button"
                className="employee-btn secondary"
                onClick={onClose}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="employee-btn primary"
              >
                {isEdit ? "Save Changes" : "Add Employee"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
