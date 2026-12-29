
import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, TicketPercent } from "lucide-react";

import OfferStats from "../../components/offers/OfferStats";
import OfferFilters from "../../components/offers/OfferFilters";
import OffersTable from "../../components/offers/OffersTable";
import OfferFormModal from "../../components/offers/OfferFormModal";

import {
  addOffer,
  deleteOffer,
  getOffers,
  updateOffer,
} from "../../services/offerService";

import "../../styles/Offers.css";

const initialFilters = {
  status: "All",
  discountType: "All",
  restaurant: "All",
};

const getErrorMessage = (error) =>
  error.response?.data?.message ||
  error.response?.data?.error ||
  error.message ||
  "Something went wrong. Please try again.";

// Normalize backend offer data for frontend display
const normalizeOffer = (offer) => {
  const restaurant = offer.restaurant;

  const startDate = offer.startDate
    ? new Date(offer.startDate)
    : null;

  const expiryDate = offer.expiryDate
    ? new Date(offer.expiryDate)
    : null;

  const now = new Date();

  let displayStatus =
    offer.status === "active" ? "Active" : "Inactive";

  if (
    offer.status === "active" &&
    expiryDate &&
    expiryDate < now
  ) {
    displayStatus = "Expired";
  } else if (
    offer.status === "active" &&
    startDate &&
    startDate > now
  ) {
    displayStatus = "Scheduled";
  }

  const restaurantId =
    typeof restaurant === "object"
      ? restaurant?._id
      : restaurant;

  const restaurantName =
    typeof restaurant === "object"
      ? restaurant?.restaurantName || "Restaurant"
      : "Restaurant";

  return {
    ...offer,

    id: offer._id || offer.id,
    _id: offer._id || offer.id,

    restaurantId,
    restaurantName,

    applicableRestaurants: restaurantName
      ? [restaurantName]
      : [],

    discountType:
      offer.discountType === "percentage"
        ? "Percentage"
        : "Fixed",

    minimumOrder:
      offer.minimumOrderAmount ??
      offer.minimumOrder ??
      0,

    usedCount:
      offer.usageCount ??
      offer.usedCount ??
      0,

    status: displayStatus,
  };
};

// Extract offers from different API response formats
const getOfferList = (response) => {
  const data = response?.data ?? response;

  const list =
    Array.isArray(data)
      ? data
      : Array.isArray(data?.offers)
      ? data.offers
      : Array.isArray(data?.data)
      ? data.data
      : Array.isArray(data?.data?.offers)
      ? data.data.offers
      : null;

  if (!list) {
    throw new Error(
      data?.message ||
        "Invalid offers response from the server."
    );
  }

  return list.map(normalizeOffer);
};

// Build backend-compatible offer payload
const buildOfferPayload = (formData) => {
  const restaurantId =
    formData.restaurantId ||
    formData.restaurant?._id ||
    (typeof formData.restaurant === "string"
      ? formData.restaurant
      : null);

  if (!restaurantId) {
    throw new Error("Please select a restaurant.");
  }

  const discountType =
    String(formData.discountType || "").toLowerCase() ===
    "percentage"
      ? "percentage"
      : "fixed";

  const usageLimit =
    formData.usageLimit === "" ||
    formData.usageLimit === undefined ||
    formData.usageLimit === null ||
    Number(formData.usageLimit) === 0
      ? null
      : Number(formData.usageLimit);

  const maximumDiscount =
    formData.maximumDiscount === "" ||
    formData.maximumDiscount === undefined ||
    formData.maximumDiscount === null
      ? null
      : Number(formData.maximumDiscount);

  return {
    restaurantId,

    title: formData.title?.trim(),

    code: formData.code?.trim().toUpperCase(),

    description: formData.description?.trim() || "",

    discountType,

    discountValue: Number(formData.discountValue),

    minimumOrderAmount: Number(
      formData.minimumOrderAmount ??
        formData.minimumOrder ??
        0
    ),

    maximumDiscount,

    startDate: formData.startDate,

    expiryDate: formData.expiryDate,

    usageLimit,

    status:
      String(formData.status || "active").toLowerCase() ===
      "inactive"
        ? "inactive"
        : "active",
  };
};

export default function Offers() {
  const [offers, setOffers] = useState([]);

  const [searchQuery, setSearchQuery] = useState("");

  const [filters, setFilters] = useState(initialFilters);

  const [isFormOpen, setIsFormOpen] = useState(false);

  const [editingOffer, setEditingOffer] = useState(null);

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

  // Load offers
  const loadOffers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getOffers();

      const offerList = getOfferList(response);

      setOffers(offerList);
    } catch (err) {
      console.error("Failed to load offers:", err);

      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOffers();
  }, [loadOffers]);

  // Filter offers
  const filteredOffers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return offers.filter((offer) => {
      const matchesSearch =
        !query ||
        [
          offer.code,
          offer.title,
          offer.description,
          offer.restaurantName,
        ]
          .filter(Boolean)
          .some((value) =>
            String(value).toLowerCase().includes(query)
          );

      const matchesStatus =
        filters.status === "All" ||
        offer.status === filters.status;

      const matchesDiscount =
        filters.discountType === "All" ||
        offer.discountType === filters.discountType;

      const matchesRestaurant =
        filters.restaurant === "All" ||
        offer.restaurantName === filters.restaurant;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesDiscount &&
        matchesRestaurant
      );
    });
  }, [offers, searchQuery, filters]);

  // Close form
  const closeForm = () => {
    if (saving) return;

    setIsFormOpen(false);
    setEditingOffer(null);
  };

  // Create or update offer
  const handleSave = async (formData) => {
    try {
      setSaving(true);

      setError("");
      setSuccess("");

      const payload = buildOfferPayload(formData);

      if (editingOffer) {
        await updateOffer(editingOffer._id, payload);

        setSuccess("Offer updated successfully.");
      } else {
        await addOffer(payload);

        setSuccess("Offer created successfully.");
      }

      await loadOffers();

      setIsFormOpen(false);
      setEditingOffer(null);
    } catch (err) {
      console.error("Offer save failed:", err);

      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Delete offer
  const handleDelete = async (id) => {
    const offer = offers.find(
      (item) => item._id === id
    );

    if (!offer) return;

    if (
      !window.confirm(
        `Delete the offer "${offer.title}"?`
      )
    ) {
      return;
    }

    try {
      setError("");
      setSuccess("");

      await deleteOffer(id);

      setSuccess("Offer deleted successfully.");

      await loadOffers();
    } catch (err) {
      console.error("Offer delete failed:", err);

      setError(getErrorMessage(err));
    }
  };

  // Reset filters
  const resetFilters = () => {
    setSearchQuery("");
    setFilters(initialFilters);
  };

  return (
    <div className="offers-page">
      <header className="offers-page-header">
        <div className="offers-page-title">
          <div className="offers-title-icon">
            <TicketPercent size={25} />
          </div>

          <div>
            <h1>Offers &amp; Coupons</h1>

            <p>
              Create and manage promotional offers for your
              restaurants.
            </p>
          </div>
        </div>

        <div className="offers-header-actions">
          <button
            type="button"
            className="offers-primary-btn"
            disabled={saving}
            onClick={() => {
              setEditingOffer(null);
              setIsFormOpen(true);
              setError("");
              setSuccess("");
            }}
          >
            <Plus size={17} />
            Create Offer
          </button>
        </div>
      </header>

      {error && (
        <p className="offer-form-error" role="alert">
          {error}
        </p>
      )}

      {success && (
        <p className="offer-success-message" role="status">
          {success}
        </p>
      )}

      {loading ? (
        <div
          className="offers-table-card"
          style={{ padding: 30 }}
        >
          Loading offers from MongoDB...
        </div>
      ) : (
        <>
          <OfferStats offers={offers} />

          <OfferFilters
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            filters={filters}
            setFilters={setFilters}
            onReset={resetFilters}
            offers={offers}
          />

          <section className="offers-summary-bar">
            <div>
              <h3>All Offers</h3>

              <p>
                Manage discounts, coupon codes and redemption
                limits.
              </p>
            </div>

            <span className="offers-summary-count">
              Showing{" "}
              <strong>{filteredOffers.length}</strong>
              {" "}of{" "}
              <strong>{offers.length}</strong>
              {" "}offers
            </span>
          </section>

          <div className="offers-table-card">
            <OffersTable
              offers={filteredOffers}
              onEdit={(offer) => {
                setEditingOffer(offer);
                setIsFormOpen(true);
                setError("");
                setSuccess("");
              }}
              onDelete={handleDelete}
            />
          </div>
        </>
      )}

      <OfferFormModal
        isOpen={isFormOpen}
        onClose={closeForm}
        onSubmit={handleSave}
        editingOffer={editingOffer}
        saving={saving}
      />
    </div>
  );
}
