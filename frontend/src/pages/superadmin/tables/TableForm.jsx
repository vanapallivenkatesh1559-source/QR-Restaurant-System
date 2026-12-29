
import { useEffect, useState } from "react";
import { X } from "lucide-react";

function getTextValue(value, fallback = "") {
  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return String(value);
  }

  if (value && typeof value === "object") {
    if (typeof value.name === "string") return value.name;
    if (typeof value.label === "string") return value.label;
  }

  return fallback;
}

const initialForm = {
  tableNumber: "",
  tableName: "",
  capacity: 2,
  type: "Indoor",
  section: "Main Hall",
  status: "Available",
  description: "",
};

export default function TableForm({
  isOpen,
  onClose,
  onSubmit,
  editingTable,
}) {
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");

  useEffect(() => {
    if (editingTable) {
      setForm({
        tableNumber: getTextValue(editingTable.tableNumber),
        tableName: getTextValue(editingTable.tableName),
        capacity: getTextValue(editingTable.capacity, "2"),
        type: getTextValue(editingTable.type, "Indoor"),
        section: getTextValue(editingTable.section, "Main Hall"),
        status: getTextValue(editingTable.status, "Available"),
        description: getTextValue(editingTable.description),
      });
    } else {
      setForm(initialForm);
    }

    setError("");
  }, [editingTable, isOpen]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!form.tableNumber.trim() || !form.tableName.trim()) {
      setError("Table number and table name are required.");
      return;
    }

    if (Number(form.capacity) < 1) {
      setError("Capacity must be at least 1.");
      return;
    }

    onSubmit({
      ...form,
      tableNumber: form.tableNumber.trim().toUpperCase(),
      tableName: form.tableName.trim(),
      capacity: Number(form.capacity),
    });
  };

  return (
    <div className="tm-overlay" onMouseDown={onClose}>
      <div
        className="tm-modal"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="tm-modal-header">
          <div>
            <h2>
              {editingTable ? "Edit Table" : "Add New Table"}
            </h2>
            <p>Enter restaurant table details.</p>
          </div>

          <button
            type="button"
            className="tm-icon-btn"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="tm-form-grid">
            <div className="tm-field">
              <label>Table Number *</label>
              <input
                type="text"
                name="tableNumber"
                placeholder="Example: T01"
                value={form.tableNumber}
                onChange={handleChange}
                required
              />
            </div>

            <div className="tm-field">
              <label>Table Name *</label>
              <input
                type="text"
                name="tableName"
                placeholder="Example: Family Table"
                value={form.tableName}
                onChange={handleChange}
                required
              />
            </div>

            <div className="tm-field">
              <label>Seating Capacity *</label>
              <input
                type="number"
                name="capacity"
                min="1"
                value={form.capacity}
                onChange={handleChange}
                required
              />
            </div>

            <div className="tm-field">
              <label>Table Type</label>
              <select
                name="type"
                value={form.type}
                onChange={handleChange}
              >
                <option value="Indoor">Indoor</option>
                <option value="Outdoor">Outdoor</option>
                <option value="VIP">VIP</option>
                <option value="Family">Family</option>
              </select>
            </div>

            <div className="tm-field">
              <label>Section</label>
              <input
                type="text"
                name="section"
                placeholder="Example: Main Hall"
                value={form.section}
                onChange={handleChange}
              />
            </div>

            <div className="tm-field">
              <label>Table Status</label>
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
              >
                <option value="Available">Available</option>
                <option value="Occupied">Occupied</option>
                <option value="Inactive">Inactive</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>

            <div className="tm-field tm-full">
              <label>Description</label>
              <textarea
                name="description"
                rows="3"
                placeholder="Enter table description"
                value={form.description}
                onChange={handleChange}
              />
            </div>
          </div>

          {error && <p className="tm-error">{error}</p>}

          <div className="tm-modal-actions">
            <button
              type="button"
              className="tm-btn tm-btn-light"
              onClick={onClose}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="tm-btn tm-btn-primary"
            >
              {editingTable ? "Update Table" : "Create Table"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
