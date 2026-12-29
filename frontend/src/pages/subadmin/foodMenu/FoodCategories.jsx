
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  RefreshCw,
  X,
  Tags,
  CheckCircle,
  XCircle,
  Eye,
} from "lucide-react";

import {
  getCategories,
  addCategory,
  updateCategory,
  deleteCategory,
  updateCategoryStatus,
} from "../../../services/foodCategoryService";

import "../../../styles/FoodCategories.css";

const emptyForm = {
  name: "",
  description: "",
  image: "",
  status: "Active",
};

function FoodCategories() {
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [viewCategory, setViewCategory] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadCategories = useCallback(async () => {
    try {
      const data = await getCategories();
      setCategories(Array.isArray(data) ? data : []);
      setError("");
    } catch (err) {
      setError(err.message || "Unable to load categories.");
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // Statistics
  const activeCount = categories.filter(
    (item) => item.status === "Active"
  ).length;

  const inactiveCount = categories.filter(
    (item) => item.status === "Inactive"
  ).length;

  // Search and filter
  const filteredCategories = useMemo(() => {
    return categories.filter((item) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        item.name?.toLowerCase().includes(searchText) ||
        item.description?.toLowerCase().includes(searchText);

      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [categories, search, statusFilter]);

  // Open add modal
  const handleAdd = () => {
    setEditingCategory(null);
    setForm(emptyForm);
    setError("");
    setShowModal(true);
  };

  // Open edit modal
  const handleEdit = (category) => {
    setEditingCategory(category);

    setForm({
      name: category.name || "",
      description: category.description || "",
      image: category.image || "",
      status: category.status || "Active",
    });

    setError("");
    setShowModal(true);
  };

  // Close modal
  const closeModal = () => {
    setShowModal(false);
    setEditingCategory(null);
    setForm(emptyForm);
    setError("");
  };

  // Save category
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError("Please enter a category name.");
      return;
    }

    try {
      if (editingCategory) {
        await updateCategory(editingCategory.id, form);
        setSuccess("Category updated successfully.");
      } else {
        await addCategory(form);
        setSuccess("Category added successfully.");
      }

      await loadCategories();
      closeModal();
    } catch (err) {
      setError(err.message || "Unable to save category.");
    }
  };

  // Delete category
  const handleDelete = async (category) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${category.name}?`
    );

    if (!confirmed) return;

    try {
      await deleteCategory(category.id);
      await loadCategories();
      setSuccess("Category deleted successfully.");
      setError("");
    } catch (err) {
      setError(err.message || "Unable to delete category.");
    }
  };

  // Change status
  const handleStatus = async (category) => {
    const newStatus =
      category.status === "Active" ? "Inactive" : "Active";

    try {
      await updateCategoryStatus(category.id, newStatus);
      await loadCategories();
      setSuccess(`Category changed to ${newStatus}.`);
      setError("");
    } catch (err) {
      setError(err.message || "Unable to update status.");
    }
  };

  return (
    <div className="food-category-page">

      {/* Page Heading */}
      <div className="food-category-heading">
        <div className="food-category-title">
          <div className="food-category-icon">
            <Tags size={24} />
          </div>

          <div>
            <h2>Food Categories</h2>
            <p>Organize and manage your restaurant food categories.</p>
          </div>
        </div>

        <button
          className="food-category-primary-btn"
          onClick={handleAdd}
        >
          <Plus size={18} />
          Add Category
        </button>
      </div>

      {/* Statistics */}
      <div className="food-category-stats">
        <div className="food-category-stat-card">
          <span>Total Food Categories</span>
          <h2>{categories.length}</h2>
          <small>All records</small>
        </div>

        <div className="food-category-stat-card">
          <span>Active</span>
          <h2>{activeCount}</h2>
          <small>Currently available</small>
        </div>

        <div className="food-category-stat-card">
          <span>Inactive</span>
          <h2>{inactiveCount}</h2>
          <small>Currently disabled</small>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="food-category-toolbar">
        <div className="food-category-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search food categories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Status</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>

        <button
          className="food-category-refresh-btn"
          onClick={loadCategories}
          title="Refresh"
        >
          <RefreshCw size={17} />
        </button>
      </div>

      {/* Messages */}
      {error && (
        <div className="food-category-error">
          {error}
        </div>
      )}

      {success && (
        <div className="food-category-success">
          {success}
        </div>
      )}

      {/* Category List */}
      <div className="food-category-table-card">
        <div className="food-category-table-header">
          <div>
            <h3>Food Categories List</h3>
            <p>Manage your restaurant food categories</p>
          </div>

          <span>{filteredCategories.length} Records</span>
        </div>

        {filteredCategories.length === 0 ? (
          <div className="food-category-empty">
            <Tags size={40} />

            <h3>No Food Categories Found</h3>

            <p>
              {search || statusFilter !== "All"
                ? "Try changing your search or filter."
                : "Add your first category to get started."}
            </p>

            {!search && statusFilter === "All" && (
              <button
                className="food-category-primary-btn"
                onClick={handleAdd}
              >
                <Plus size={17} />
                Add Category
              </button>
            )}
          </div>
        ) : (
          <div className="food-category-table-wrapper">
            <table className="food-category-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th>Created Date</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredCategories.map((category) => (
                  <tr key={category.id}>
                    <td>
                      <div className="food-category-name">
                        {category.image ? (
                          <img
                            src={category.image}
                            alt={category.name}
                          />
                        ) : (
                          <div className="food-category-placeholder">
                            <Tags size={19} />
                          </div>
                        )}

                        <strong>{category.name}</strong>
                      </div>
                    </td>

                    <td>{category.description || "—"}</td>

                    <td>
                      <span
                        className={`food-category-status ${
                          category.status === "Active"
                            ? "active"
                            : "inactive"
                        }`}
                      >
                        {category.status}
                      </span>
                    </td>

                    <td>
                      {category.createdAt
                        ? new Date(
                            category.createdAt
                          ).toLocaleDateString()
                        : "—"}
                    </td>

                    <td>
                      <div className="food-category-actions">
                        <button
                          title="View"
                          onClick={() => setViewCategory(category)}
                        >
                          <Eye size={17} />
                        </button>

                        <button
                          title="Edit"
                          onClick={() => handleEdit(category)}
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          title="Change Status"
                          onClick={() => handleStatus(category)}
                        >
                          {category.status === "Active" ? (
                            <XCircle size={17} />
                          ) : (
                            <CheckCircle size={17} />
                          )}
                        </button>

                        <button
                          title="Delete"
                          className="delete"
                          onClick={() => handleDelete(category)}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="food-category-overlay">
          <div className="food-category-modal">
            <div className="food-category-modal-header">
              <div>
                <h3>
                  {editingCategory
                    ? "Edit Food Category"
                    : "Add Food Category"}
                </h3>
                <p>Enter category information below.</p>
              </div>

              <button type="button" onClick={closeModal}>
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>Category Name *</label>

              <input
                type="text"
                placeholder="Example: Starters"
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                required
              />

              <label>Description</label>

              <textarea
                rows="3"
                placeholder="Enter category description"
                value={form.description}
                onChange={(e) =>
                  setForm({
                    ...form,
                    description: e.target.value,
                  })
                }
              />

              <label>Image URL</label>

              <input
                type="url"
                placeholder="https://example.com/image.jpg"
                value={form.image}
                onChange={(e) =>
                  setForm({ ...form, image: e.target.value })
                }
              />

              <label>Status</label>

              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value })
                }
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>

              {error && (
                <div className="food-category-error">{error}</div>
              )}

              <div className="food-category-modal-actions">
                <button type="button" onClick={closeModal}>
                  Cancel
                </button>

                <button
                  type="submit"
                  className="food-category-primary-btn"
                >
                  {editingCategory ? "Update Category" : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Modal */}
      {viewCategory && (
        <div className="food-category-overlay">
          <div className="food-category-modal">
            <div className="food-category-modal-header">
              <h3>Category Details</h3>

              <button
                type="button"
                onClick={() => setViewCategory(null)}
              >
                <X size={21} />
              </button>
            </div>

            {viewCategory.image && (
              <img
                className="food-category-view-image"
                src={viewCategory.image}
                alt={viewCategory.name}
              />
            )}

            <p>
              <strong>Name:</strong> {viewCategory.name}
            </p>

            <p>
              <strong>Description:</strong>{" "}
              {viewCategory.description || "No description"}
            </p>

            <p>
              <strong>Status:</strong> {viewCategory.status}
            </p>

            <button
              className="food-category-primary-btn"
              onClick={() => setViewCategory(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default FoodCategories;
