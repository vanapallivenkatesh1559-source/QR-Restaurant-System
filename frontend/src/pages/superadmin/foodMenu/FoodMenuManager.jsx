
import { useEffect, useMemo, useState, useCallback } from "react";
import { useAuth } from "../../../context/AuthContext";

import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  Utensils,
  AlertCircle,
} from "lucide-react";

import {
  foodMenuService,
  resolveMenuImageUrl,
} from "../../../services/foodMenuService";
import { getCategories } from "../../../services/foodCategoryService";
import { getRestaurants } from "../../../services/restaurantService";

import "./FoodMenu.css";

export default function FoodMenuManager({
  type,
  title,
  subtitle,
  singular,
  fields = [],
  columns = [],
  icon: Icon = Utensils,
  restaurantId: propRestaurantId = "",
}) {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [restaurants, setRestaurants] = useState([]);

  const [selectedRestaurantId, setSelectedRestaurantId] =
    useState(propRestaurantId);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [restaurantsLoading, setRestaurantsLoading] = useState(false);

  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");

  const [form, setForm] = useState({});
  const { user: currentUser } = useAuth();

  // ------------------------------------------
  // USER ROLE
  // ------------------------------------------

  const isSuperAdmin = currentUser?.role === "super_admin";
  const requiresRestaurantSelection =
    isSuperAdmin &&
    ["menuItems", "categories", "extras"].includes(type);

  // ------------------------------------------
  // HELPERS
  // ------------------------------------------

  const getTextValue = (value, fallback = "") => {
    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      return String(value);
    }

    if (value && typeof value === "object") {
      if (value.name) return String(value.name);
      if (value.title) return String(value.title);
      if (value.label) return String(value.label);
      if (value._id) return String(value._id);
      if (value.id) return String(value.id);
    }

    return fallback;
  };

  const getItemId = (item) => item?._id || item?.id;

  // Backend uses isAvailable.
  // Older localStorage records may use status.
  const getItemStatus = (item) => {
    if (typeof item?.isAvailable === "boolean") {
      return item.isAvailable ? "Active" : "Inactive";
    }

    return item?.status === "Inactive" ? "Inactive" : "Active";
  };

  const getRestaurantId = () => {
    if (isSuperAdmin) {
      return selectedRestaurantId;
    }

    return "";
  };

  // ------------------------------------------
  // LOAD RESTAURANTS FOR SUPER ADMIN
  // ------------------------------------------

  const loadRestaurants = useCallback(async () => {
    if (!isSuperAdmin) return;

    setRestaurantsLoading(true);

    try {
      const result = await getRestaurants();

      const data = Array.isArray(result)
        ? result
        : result?.restaurants ||
          result?.data?.restaurants ||
          result?.data ||
          [];

      setRestaurants(Array.isArray(data) ? data : []);

      // Automatically select the first restaurant
      // if no restaurant has already been selected.
      if (!propRestaurantId && !selectedRestaurantId && data.length > 0) {
        setSelectedRestaurantId(
          String(data[0]._id || data[0].id)
        );
      }
    } catch (err) {
      console.error("Restaurant loading error:", err);
      setError(
        err.message || "Unable to load restaurants."
      );
    } finally {
      setRestaurantsLoading(false);
    }
  }, [isSuperAdmin, propRestaurantId, selectedRestaurantId]);

  // ------------------------------------------
  // LOAD CATEGORIES
  // ------------------------------------------

  const loadCategories = useCallback(async () => {
    if (isSuperAdmin && !selectedRestaurantId) {
      setCategories([]);
      return;
    }

    try {
      const restaurantId = isSuperAdmin
        ? selectedRestaurantId
        : "";
      const result = await getCategories(restaurantId);

      setCategories(Array.isArray(result) ? result : []);
    } catch (err) {
      console.error("Category loading error:", err);
      setCategories([]);
    }
  }, [isSuperAdmin, selectedRestaurantId]);

  // ------------------------------------------
  // LOAD MENU ITEMS
  // ------------------------------------------

  const loadItems = useCallback(async () => {
    if (requiresRestaurantSelection && !selectedRestaurantId) {
      setItems([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const restaurantId = isSuperAdmin
        ? selectedRestaurantId
        : "";
      const result = await foodMenuService.getAll(type, restaurantId);

      const data = Array.isArray(result)
        ? result
        : result?.menus ||
          result?.menuItems ||
          result?.items ||
          result?.data ||
          [];

      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Food menu loading error:", err);

      setItems([]);

      setError(
        err.message || `Unable to load ${title.toLowerCase()}.`
      );
    } finally {
      setLoading(false);
    }
  }, [
    type,
    selectedRestaurantId,
    isSuperAdmin,
    requiresRestaurantSelection,
    title,
  ]);

  // ------------------------------------------
  // INITIAL LOAD
  // ------------------------------------------

  useEffect(() => {
    loadCategories();
    loadRestaurants();
  }, [loadCategories, loadRestaurants]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  // ------------------------------------------
  // CATEGORY NAME
  // ------------------------------------------

  const getCategoryName = (categoryValue) => {
    if (!categoryValue) return "-";

    const value = getTextValue(categoryValue);

    const category = categories.find((item) => {
      const id = String(item._id || item.id || "");
      const name = String(item.name || "");

      return (
        id === value ||
        name.toLowerCase() === value.toLowerCase()
      );
    });

    if (category) return category.name;

    if (typeof categoryValue === "object") {
      return categoryValue.name || "-";
    }

    // Backend stores category as a string.
    return value;
  };

  // ------------------------------------------
  // SEARCH AND FILTER
  // ------------------------------------------

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const searchText = search.toLowerCase();

      const categoryValue =
        item.category ?? item.categoryId;

      const categoryName = getCategoryName(categoryValue);

      const matchesSearch = [
        ...Object.values(item).map((value) =>
          getTextValue(value)
        ),
        categoryName,
      ].some((value) =>
        value.toLowerCase().includes(searchText)
      );

      const matchesStatus =
        statusFilter === "All" ||
        getItemStatus(item) === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [items, search, statusFilter, categories]);

  // ------------------------------------------
  // OPEN ADD MODAL
  // ------------------------------------------

  const openAdd = () => {
    const initial = {};

    fields.forEach((field) => {
      initial[field.name] = field.defaultValue ?? "";
    });

    initial.status = "Active";

    setEditing(null);
    setForm(initial);
    setFormError("");
    setError("");
    setShowModal(true);
  };

  // ------------------------------------------
  // OPEN EDIT MODAL
  // ------------------------------------------

  const openEdit = (item) => {
    const editForm = { ...item };

    // Support both backend category and frontend categoryId.
    if (editForm.category !== undefined) {
      const matchingCategory = categories.find(
        (category) =>
          String(category.name).toLowerCase() ===
          String(editForm.category).toLowerCase()
      );

      if (matchingCategory) {
        editForm.categoryId = String(
          matchingCategory._id || matchingCategory.id
        );
      } else {
        editForm.categoryId = editForm.category;
      }
    }

    editForm.status = getItemStatus(item);

    setEditing(item);
    setForm(editForm);
    setFormError("");
    setError("");
    setShowModal(true);
  };

  // ------------------------------------------
  // CLOSE MODAL
  // ------------------------------------------

  const closeModal = () => {
    setShowModal(false);
    setEditing(null);
    setForm({});
    setFormError("");
  };

  // ------------------------------------------
  // FORM CHANGE
  // ------------------------------------------

  const handleChange = (name, value) => {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleImageSelect = async (event) => {
    const input = event.currentTarget;
    const file = input.files?.[0];

    if (!file) return;

    setImageUploading(true);
    setFormError("");

    try {
      const image = await foodMenuService.uploadMenuImage(
        file,
        getRestaurantId()
      );
      handleChange("image", image);
    } catch (err) {
      console.error("Menu image upload error:", err);
      setFormError(err.message || "Unable to upload the image.");
    } finally {
      setImageUploading(false);
      input.value = "";
    }
  };

  // ------------------------------------------
  // SAVE ITEM
  // ------------------------------------------

  const handleSave = async (event) => {
    event.preventDefault();

    setSaving(true);
    setFormError("");
    setError("");

    try {
      if (requiresRestaurantSelection && !selectedRestaurantId) {
        throw new Error("Please select a restaurant first.");
      }

      for (const field of fields) {
        if (
          field.required &&
          !String(form[field.name] ?? "").trim()
        ) {
          throw new Error(`${field.label} is required.`);
        }
      }

      if (
        form.price !== undefined &&
        form.price !== "" &&
        (
          !Number.isFinite(Number(form.price)) ||
          Number(form.price) < 0
        )
      ) {
        throw new Error("Please enter a valid price.");
      }

      // Convert frontend categoryId into backend category.
      const payload = { ...form };

      if (payload.categoryId !== undefined) {
        payload.category = payload.categoryId
          ? getCategoryName(payload.categoryId)
          : "";
        delete payload.categoryId;
      }

      if (type === "menuItems") {
        payload.isAvailable = payload.status !== "Inactive";
        delete payload.status;
      }

      if (editing) {
        await foodMenuService.update(
          type,
          getItemId(editing),
          payload,
          getRestaurantId()
        );
      } else {
        await foodMenuService.create(
          type,
          payload,
          getRestaurantId()
        );
      }

      closeModal();

      // Reload from MongoDB API.
      await loadItems();
    } catch (err) {
      console.error("Food menu save error:", err);

      setFormError(
        err.message || "Unable to save the item."
      );
    } finally {
      setSaving(false);
    }
  };

  // ------------------------------------------
  // DELETE ITEM
  // ------------------------------------------

  const handleDelete = async (item) => {
    const itemName = getTextValue(item.name, singular);

    const confirmed = window.confirm(
      `Are you sure you want to delete "${itemName}"?`
    );

    if (!confirmed) return;

    setError("");

    try {
      await foodMenuService.delete(
        type,
        getItemId(item),
        getRestaurantId()
      );

      await loadItems();
    } catch (err) {
      console.error("Food menu delete error:", err);

      setError(err.message || "Unable to delete item.");
    }
  };

  // ------------------------------------------
  // CHANGE STATUS
  // ------------------------------------------

  const handleStatus = async (item) => {
    const newStatus =
      getItemStatus(item) === "Active"
        ? "Inactive"
        : "Active";

    setError("");

    try {
      await foodMenuService.updateStatus(
        type,
        getItemId(item),
        newStatus,
        getRestaurantId()
      );

      await loadItems();
    } catch (err) {
      console.error("Food menu status error:", err);

      setError(err.message || "Unable to update status.");
    }
  };

  // ------------------------------------------
  // TABLE VALUE
  // ------------------------------------------

  const getValue = (item, key) => {
    let value = item[key];

    if (key === "categoryId" || key === "category") {
      value = item.category ?? item.categoryId;

      return getCategoryName(value);
    }

    if (
      value === undefined ||
      value === null ||
      value === ""
    ) {
      return "-";
    }

    if (key === "price" || key === "basePrice") {
      const number = Number(value);

      return Number.isFinite(number)
        ? `₹${number.toLocaleString("en-IN")}`
        : getTextValue(value, "-");
    }

    if (key === "availability") {
      return item.isAvailable === false
        ? "Unavailable"
        : "Available";
    }

    return getTextValue(value, "-");
  };

  // ------------------------------------------
  // FORM FIELDS
  // ------------------------------------------

  const renderField = (field) => {
    const value = form[field.name] ?? "";

    if (field.type === "file" && field.name === "image") {
      const imageUrl = resolveMenuImageUrl(form.image);

      return (
        <>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleImageSelect}
            disabled={saving || imageUploading}
          />
          <small>JPG, PNG, WEBP, or GIF. Maximum size: 5 MB.</small>
          {imageUrl && (
            <img
              className="food-image-preview"
              src={imageUrl}
              alt="Menu item preview"
            />
          )}
        </>
      );
    }

    if (
      field.name === "categoryId" ||
      field.name === "category"
    ) {
      return (
        <select
          value={getTextValue(value)}
          required={field.required}
          onChange={(event) =>
            handleChange(field.name, event.target.value)
          }
        >
          <option value="">
            {field.required
              ? "Select Food Category"
              : "No category (optional)"}
          </option>

          {categories.map((category) => {
            const categoryId = String(
              category._id || category.id
            );

            return (
              <option
                key={categoryId}
                value={
                  field.name === "category"
                    ? category.name
                    : categoryId
                }
              >
                {category.name}
                {category.status === "Inactive"
                  ? " (Inactive)"
                  : ""}
              </option>
            );
          })}
        </select>
      );
    }

    if (field.type === "select") {
      return (
        <select
          value={getTextValue(value)}
          required={field.required}
          onChange={(event) =>
            handleChange(field.name, event.target.value)
          }
        >
          <option value="">Select {field.label}</option>

          {(field.options || []).map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      );
    }

    if (field.type === "textarea") {
      return (
        <textarea
          value={getTextValue(value)}
          placeholder={
            field.placeholder || `Enter ${field.label}`
          }
          required={field.required}
          onChange={(event) =>
            handleChange(field.name, event.target.value)
          }
          rows={3}
        />
      );
    }

    return (
      <input
        type={field.type || "text"}
        value={getTextValue(value)}
        placeholder={
          field.placeholder || `Enter ${field.label}`
        }
        required={field.required}
        min={field.type === "number" ? "0" : undefined}
        step={field.type === "number" ? "0.01" : undefined}
        onChange={(event) =>
          handleChange(field.name, event.target.value)
        }
      />
    );
  };

  // ------------------------------------------
  // RENDER
  // ------------------------------------------

  return (
    <div className="food-page">

      {/* HEADER */}
      <div className="food-page-header">
        <div className="food-heading">
          <div className="food-icon">
            <Icon size={23} />
          </div>

          <div>
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
        </div>

        <button
          className="food-primary-btn"
          onClick={openAdd}
          disabled={
            loading ||
            (requiresRestaurantSelection && !selectedRestaurantId)
          }
        >
          <Plus size={18} />
          Add {singular}
        </button>
      </div>

      {/* SUPER ADMIN RESTAURANT SELECTOR */}
      {requiresRestaurantSelection && (
        <div className="food-toolbar">
          <label htmlFor="food-restaurant-select">
            Select Restaurant
          </label>

          <select
            id="food-restaurant-select"
            value={selectedRestaurantId}
            disabled={restaurantsLoading}
            onChange={(event) =>
              setSelectedRestaurantId(event.target.value)
            }
          >
            <option value="">
              {restaurantsLoading
                ? "Loading restaurants..."
                : "Select Restaurant"}
            </option>

            {restaurants.map((restaurant) => (
              <option
                key={restaurant._id || restaurant.id}
                value={restaurant._id || restaurant.id}
              >
                {restaurant.name || restaurant.restaurantName}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* STATISTICS */}
      <div className="food-stats">
        <div className="food-stat-card">
          <span>Total {title}</span>
          <h2>{items.length}</h2>
          <small>All records</small>
        </div>

        <div className="food-stat-card">
          <span>Active</span>
          <h2>
            {items.filter(
              (item) => getItemStatus(item) === "Active"
            ).length}
          </h2>
          <small>Currently available</small>
        </div>

        <div className="food-stat-card">
          <span>Inactive</span>
          <h2>
            {items.filter(
              (item) => getItemStatus(item) === "Inactive"
            ).length}
          </h2>
          <small>Currently disabled</small>
        </div>
      </div>

      {/* TOOLBAR */}
      <div className="food-toolbar">
        <div className="food-search">
          <Search size={18} />

          <input
            placeholder={`Search ${title.toLowerCase()}...`}
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) =>
            setStatusFilter(event.target.value)
          }
        >
          <option value="All">All Status</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>

        <button
          className="food-refresh"
          onClick={loadItems}
          title="Refresh"
          disabled={loading}
        >
          <RefreshCw size={17} />
        </button>
      </div>

      {/* ERROR */}
      {error && (
        <div className="food-error">
          <AlertCircle size={17} />
          {error}
        </div>
      )}

      {/* TABLE */}
      <div className="food-table-card">
        <div className="food-table-heading">
          <div>
            <h3>{title} List</h3>
            <p>
              Manage your restaurant {title.toLowerCase()}
            </p>
          </div>

          <span>{filteredItems.length} Records</span>
        </div>

        {loading ? (
          <div className="food-empty">
            <RefreshCw className="food-spin" size={25} />
            <p>Loading {title.toLowerCase()}...</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="food-empty">
            <Icon size={35} />

            <h3>No {title} Found</h3>

            <p>
              {requiresRestaurantSelection && !selectedRestaurantId
                ? "Select a restaurant to view its menu items."
                : search || statusFilter !== "All"
                  ? "Try changing your search or filter."
                  : `Add your first ${singular.toLowerCase()} to get started.`}
            </p>

            {!search &&
              statusFilter === "All" &&
              (!isSuperAdmin || selectedRestaurantId) && (
                <button
                  className="food-primary-btn"
                  onClick={openAdd}
                >
                  <Plus size={17} />
                  Add {singular}
                </button>
              )}
          </div>
        ) : (
          <div className="food-table-scroll">
            <table className="food-table">
              <thead>
                <tr>
                  {columns.map((column) => (
                    <th key={column.key}>
                      {column.label}
                    </th>
                  ))}

                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredItems.map((item, index) => {
                  const status = getItemStatus(item);

                  return (
                    <tr
                      key={
                        getItemId(item) ||
                        `${item.name || "item"}-${index}`
                      }
                    >
                      {columns.map((column) => (
                        <td key={column.key}>
                          {column.key === "image" && item.image ? (
                            <img
                              className="food-table-image"
                              src={resolveMenuImageUrl(getTextValue(item.image))}
                              alt={getTextValue(item.name, "Food")}
                            />
                          ) : column.key === "name" ? (
                            <strong>
                              {getValue(item, column.key)}
                            </strong>
                          ) : (
                            getValue(item, column.key)
                          )}
                        </td>
                      ))}

                      <td>
                        <button
                          className={`food-status ${
                            status === "Active"
                              ? "active"
                              : "inactive"
                          }`}
                          onClick={() => handleStatus(item)}
                          title="Click to change status"
                        >
                          {status}
                        </button>
                      </td>

                      <td>
                        <div className="food-actions">
                          <button
                            onClick={() => openEdit(item)}
                            title="Edit"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            className="delete"
                            onClick={() => handleDelete(item)}
                            title="Delete"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ADD / EDIT MODAL */}
      {showModal && (
        <div className="food-modal-overlay">
          <div className="food-modal">

            <div className="food-modal-header">
              <div>
                <h2>
                  {editing
                    ? `Edit ${singular}`
                    : `Add ${singular}`}
                </h2>

                <p>Enter the details below.</p>
              </div>

              <button
                type="button"
                className="food-close"
                onClick={closeModal}
                disabled={saving || imageUploading}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="food-form-grid">
                {fields.map((field) => (
                  <div
                    className={`food-field ${
                      field.fullWidth ? "full-width" : ""
                    }`}
                    key={field.name}
                  >
                    <label>
                      {field.label}
                      {field.required ? " *" : ""}
                    </label>

                    {renderField(field)}
                  </div>
                ))}

                <div className="food-field">
                  <label>Status</label>

                  <select
                    value={getTextValue(form.status, "Active")}
                    onChange={(event) =>
                      handleChange("status", event.target.value)
                    }
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {formError && (
                <div className="food-error">
                  <AlertCircle size={17} />
                  {formError}
                </div>
              )}

              <div className="food-modal-footer">
                <button
                  type="button"
                  className="food-cancel-btn"
                  onClick={closeModal}
                  disabled={saving || imageUploading}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="food-primary-btn"
                  disabled={saving || imageUploading}
                >
                  {imageUploading
                    ? "Uploading image..."
                    : saving
                      ? "Saving..."
                    : editing
                      ? "Update"
                      : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
