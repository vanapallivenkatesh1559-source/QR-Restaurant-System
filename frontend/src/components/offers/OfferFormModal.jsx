
import { useEffect, useState } from "react";
import { X, TicketPercent } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { getRestaurants } from "../../services/restaurantService";

const initialForm = {
  restaurantId: "",
  code: "",
  title: "",
  description: "",
  discountType: "Percentage",
  discountValue: "",
  minimumOrder: "",
  maximumDiscount: "",
  startDate: "",
  expiryDate: "",
  usageLimit: "",
  status: "Active",
};

export default function OfferFormModal({
  isOpen,
  onClose,
  onSubmit,
  editingOffer,
  saving = false,
}) {
  const { user } = useAuth();
  const isSubAdmin = user?.role === "sub_admin";
  const [formData, setFormData] = useState(initialForm);

  const [restaurants, setRestaurants] = useState([]);

  const [loadingRestaurants, setLoadingRestaurants] =
    useState(false);

  const [error, setError] = useState("");

  // Load restaurants from MongoDB
  useEffect(() => {
    if (!isOpen || isSubAdmin) return;

    let isMounted = true;

    const loadRestaurants = async () => {
      try {
        setLoadingRestaurants(true);
        setError("");

        const data = await getRestaurants();

        if (isMounted) {
          setRestaurants(data);
        }
      } catch (err) {
        console.error("Restaurant loading error:", err);

        if (isMounted) {
          setError(
            err.message || "Failed to load restaurants."
          );
        }
      } finally {
        if (isMounted) {
          setLoadingRestaurants(false);
        }
      }
    };

    loadRestaurants();

    return () => {
      isMounted = false;
    };
  }, [isOpen, isSubAdmin]);

  // Initialize form
  useEffect(() => {
    if (!isOpen) return;

    setError("");

    if (editingOffer) {
      const restaurantId =
        editingOffer.restaurantId ||
        editingOffer.restaurant?._id ||
        (typeof editingOffer.restaurant === "string"
          ? editingOffer.restaurant
          : "");

      const actualStatus =
        editingOffer.status === "Inactive" ||
        editingOffer.status === "inactive"
          ? "Inactive"
          : "Active";

      setFormData({
        ...initialForm,
        ...editingOffer,

        restaurantId,

        discountType:
          editingOffer.discountType === "percentage" ||
          editingOffer.discountType === "Percentage"
            ? "Percentage"
            : "Fixed",

        minimumOrder:
          editingOffer.minimumOrderAmount ??
          editingOffer.minimumOrder ??
          "",

        maximumDiscount:
          editingOffer.maximumDiscount ?? "",

        usageLimit:
          editingOffer.usageLimit ?? "",

        startDate: editingOffer.startDate
          ? String(editingOffer.startDate).slice(0, 10)
          : "",

        expiryDate: editingOffer.expiryDate
          ? String(editingOffer.expiryDate).slice(0, 10)
          : "",

        status: actualStatus,
      });
    } else {
      setFormData({
        ...initialForm,
        restaurantId: isSubAdmin
          ? user?.restaurant?.id ||
            user?.restaurant?._id ||
            user?.restaurantId ||
            ""
          : "",
      });
    }
  }, [isOpen, editingOffer, isSubAdmin, user]);

  if (!isOpen) return null;

  // Handle input changes
  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Submit form
  const handleSubmit = (event) => {
    event.preventDefault();

    setError("");

    const code = formData.code.trim().toUpperCase();

    const title = formData.title.trim();

    const discountValue = Number(formData.discountValue);

    const minimumOrder =
      formData.minimumOrder === ""
        ? 0
        : Number(formData.minimumOrder);

    const maximumDiscount =
      formData.maximumDiscount === ""
        ? null
        : Number(formData.maximumDiscount);

    const usageLimit =
      formData.usageLimit === "" ||
      Number(formData.usageLimit) === 0
        ? null
        : Number(formData.usageLimit);

    if (!formData.restaurantId) {
      setError("Please select a restaurant.");
      return;
    }

    if (!code || !title) {
      setError("Please enter coupon code and offer title.");
      return;
    }

    if (!/^[A-Z0-9_-]{3,20}$/.test(code)) {
      setError(
        "Coupon code must be 3–20 characters using letters, numbers, hyphens or underscores."
      );
      return;
    }

    if (
      !Number.isFinite(discountValue) ||
      discountValue <= 0
    ) {
      setError("Please enter a valid discount value.");
      return;
    }

    if (
      formData.discountType === "Percentage" &&
      discountValue > 100
    ) {
      setError("Percentage discount cannot exceed 100%.");
      return;
    }

    if (
      !Number.isFinite(minimumOrder) ||
      minimumOrder < 0
    ) {
      setError("Please enter a valid minimum order amount.");
      return;
    }

    if (
      maximumDiscount !== null &&
      (!Number.isFinite(maximumDiscount) ||
        maximumDiscount < 0)
    ) {
      setError("Please enter a valid maximum discount.");
      return;
    }

    if (
      usageLimit !== null &&
      (!Number.isInteger(usageLimit) || usageLimit < 1)
    ) {
      setError(
        "Usage limit must be a positive whole number or zero."
      );
      return;
    }

    if (!formData.startDate || !formData.expiryDate) {
      setError("Please select offer start and expiry dates.");
      return;
    }

    if (formData.expiryDate <= formData.startDate) {
      setError("Expiry date must be after the start date.");
      return;
    }

    if (!isSubAdmin) {
      const selectedRestaurant = restaurants.find(
        (restaurant) =>
          restaurant._id === formData.restaurantId
      );

      if (!selectedRestaurant) {
        setError(
          "Selected restaurant was not found. Please select again."
        );
        return;
      }

      if (
        String(selectedRestaurant.status).toLowerCase() ===
        "inactive"
      ) {
        setError(
          "You cannot create an offer for an inactive restaurant."
        );
        return;
      }
    }

    const payload = {
      restaurantId: formData.restaurantId,

      code,

      title,

      description: formData.description.trim(),

      discountType:
        formData.discountType === "Percentage"
          ? "percentage"
          : "fixed",

      discountValue,

      minimumOrderAmount: minimumOrder,

      maximumDiscount,

      startDate: formData.startDate,

      expiryDate: formData.expiryDate,

      usageLimit,

      status:
        formData.status === "Inactive"
          ? "inactive"
          : "active",
    };

    onSubmit(payload);
  };

  return (
    <div
      className="offer-modal-overlay"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !saving
        ) {
          onClose();
        }
      }}
    >
      <div
        className="offer-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="offer-modal-title"
      >
        {/* HEADER */}

        <div className="offer-modal-header">
          <div className="offer-modal-heading">
            <div className="offer-modal-icon">
              <TicketPercent size={22} />
            </div>

            <div>
              <h2 id="offer-modal-title">
                {editingOffer
                  ? "Edit Offer"
                  : "Create New Offer"}
              </h2>

              <p>
                Configure your restaurant coupon details.
              </p>
            </div>
          </div>

          <button
            type="button"
            className="offer-modal-close"
            onClick={onClose}
            disabled={saving}
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="offer-modal-body">
            {error && (
              <div
                className="offer-form-error"
                role="alert"
              >
                {error}
              </div>
            )}

            {/* RESTAURANT */}

            <div className="offer-form-section">
              <h3>Applicable Restaurant</h3>

              <div className="offer-form-grid">
                <div className="offer-form-group full-width">
                  {isSubAdmin ? (
                    <p>
                      This offer applies to{" "}
                      {user?.restaurant?.restaurantName ||
                        "your restaurant"}.
                    </p>
                  ) : (
                    <>
                      <label>
                        Select Restaurant <span>*</span>
                      </label>

                      <select
                        name="restaurantId"
                        value={formData.restaurantId}
                        onChange={handleChange}
                        required
                        disabled={loadingRestaurants || saving}
                      >
                        <option value="">
                          {loadingRestaurants
                            ? "Loading restaurants..."
                            : "Select a restaurant"}
                        </option>

                        {restaurants.map((restaurant) => (
                          <option
                            key={restaurant._id}
                            value={restaurant._id}
                            disabled={
                              String(restaurant.status).toLowerCase() ===
                              "inactive"
                            }
                          >
                            {restaurant.restaurantName}
                            {String(
                              restaurant.status
                            ).toLowerCase() === "inactive"
                              ? " (Inactive)"
                              : ""}
                          </option>
                        ))}
                      </select>

                      {!loadingRestaurants &&
                        restaurants.length === 0 && (
                          <small>
                            No restaurants found. Please create a
                            restaurant first.
                          </small>
                        )}
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* BASIC INFORMATION */}

            <div className="offer-form-section">
              <h3>Basic Information</h3>

              <div className="offer-form-grid">
                <div className="offer-form-group">
                  <label>
                    Offer Title <span>*</span>
                  </label>

                  <input
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    placeholder="e.g. Welcome Discount"
                    maxLength={100}
                    required
                    disabled={saving}
                  />
                </div>

                <div className="offer-form-group">
                  <label>
                    Coupon Code <span>*</span>
                  </label>

                  <input
                    name="code"
                    value={formData.code}
                    onChange={handleChange}
                    placeholder="e.g. WELCOME20"
                    maxLength={20}
                    required
                    disabled={saving}
                  />
                </div>

                <div className="offer-form-group full-width">
                  <label>Description</label>

                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Describe this offer..."
                    rows={3}
                    maxLength={500}
                    disabled={saving}
                  />
                </div>
              </div>
            </div>

            {/* DISCOUNT SETTINGS */}

            <div className="offer-form-section">
              <h3>Discount Settings</h3>

              <div className="offer-form-grid">
                <div className="offer-form-group">
                  <label>Discount Type</label>

                  <select
                    name="discountType"
                    value={formData.discountType}
                    onChange={handleChange}
                    disabled={saving}
                  >
                    <option value="Percentage">
                      Percentage (%)
                    </option>

                    <option value="Fixed">
                      Fixed Amount (₹)
                    </option>
                  </select>
                </div>

                <div className="offer-form-group">
                  <label>
                    Discount Value <span>*</span>
                  </label>

                  <input
                    type="number"
                    name="discountValue"
                    value={formData.discountValue}
                    onChange={handleChange}
                    placeholder={
                      formData.discountType === "Percentage"
                        ? "e.g. 20"
                        : "e.g. 100"
                    }
                    min="0.01"
                    step="0.01"
                    required
                    disabled={saving}
                  />
                </div>

                <div className="offer-form-group">
                  <label>Minimum Order Amount (₹)</label>

                  <input
                    type="number"
                    name="minimumOrder"
                    value={formData.minimumOrder}
                    onChange={handleChange}
                    placeholder="e.g. 299"
                    min="0"
                    step="0.01"
                    disabled={saving}
                  />
                </div>

                <div className="offer-form-group">
                  <label>Maximum Discount (₹)</label>

                  <input
                    type="number"
                    name="maximumDiscount"
                    value={formData.maximumDiscount}
                    onChange={handleChange}
                    placeholder="e.g. 150"
                    min="0"
                    step="0.01"
                    disabled={saving}
                  />
                </div>
              </div>
            </div>

            {/* VALIDITY AND USAGE */}

            <div className="offer-form-section">
              <h3>Validity &amp; Usage</h3>

              <div className="offer-form-grid">
                <div className="offer-form-group">
                  <label>
                    Start Date <span>*</span>
                  </label>

                  <input
                    type="date"
                    name="startDate"
                    value={formData.startDate}
                    onChange={handleChange}
                    required
                    disabled={saving}
                  />
                </div>

                <div className="offer-form-group">
                  <label>
                    Expiry Date <span>*</span>
                  </label>

                  <input
                    type="date"
                    name="expiryDate"
                    value={formData.expiryDate}
                    onChange={handleChange}
                    min={formData.startDate || undefined}
                    required
                    disabled={saving}
                  />
                </div>

                <div className="offer-form-group">
                  <label>Usage Limit</label>

                  <input
                    type="number"
                    name="usageLimit"
                    value={formData.usageLimit}
                    onChange={handleChange}
                    placeholder="0 = Unlimited"
                    min="0"
                    step="1"
                    disabled={saving}
                  />

                  <small>
                    Enter 0 for unlimited usage.
                  </small>
                </div>

                <div className="offer-form-group">
                  <label>Offer Status</label>

                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    disabled={saving}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* FOOTER */}

          <div className="offer-modal-footer">
            <button
              type="button"
              className="offer-cancel-btn"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="offer-save-btn"
              disabled={saving || loadingRestaurants}
            >
              {saving
                ? "Saving..."
                : editingOffer
                ? "Save Changes"
                : "Create Offer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
