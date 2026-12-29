
import {
  Edit,
  Trash2,
  TicketPercent,
  MoreVertical,
} from "lucide-react";

export default function OffersTable({
  offers = [],
  onEdit,
  onDelete,
}) {
  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(`${date}T00:00:00`).toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  };

  const formatDiscount = (offer) => {
    return offer.discountType === "Percentage"
      ? `${offer.discountValue}% OFF`
      : `₹${Number(offer.discountValue).toLocaleString("en-IN")} OFF`;
  };

  const getStatusClass = (status) => {
    const classes = {
      Active: "active",
      Scheduled: "scheduled",
      Expired: "expired",
      Inactive: "inactive",
    };

    return classes[status] || "inactive";
  };

  if (offers.length === 0) {
    return (
      <div className="offers-empty-state">
        <TicketPercent size={42} />

        <h3>No offers found</h3>

        <p>
          No coupons match your search or selected filters.
        </p>
      </div>
    );
  }

  return (
    <div className="offers-table-wrapper">
      <table className="offers-table">
        <thead>
          <tr>
            <th>OFFER DETAILS</th>
            <th>DISCOUNT</th>
            <th>RESTAURANT</th>
            <th>USAGE</th>
            <th>VALIDITY</th>
            <th>STATUS</th>
            <th>ACTIONS</th>
          </tr>
        </thead>

        <tbody>
          {offers.map((offer) => (
            <tr key={offer.id}>
              {/* Offer Details */}
              <td>
                <div className="offer-details-cell">
                  <div className="offer-table-icon">
                    <TicketPercent size={19} />
                  </div>

                  <div>
                    <strong>{offer.title}</strong>

                    <span className="offer-code">
                      {offer.code}
                    </span>
                  </div>
                </div>
              </td>

              {/* Discount */}
              <td>
                <div className="offer-discount-cell">
                  <strong>{formatDiscount(offer)}</strong>

                  <span>
                    Min. order ₹
                    {Number(offer.minimumOrder || 0).toLocaleString("en-IN")}
                  </span>
                </div>
              </td>

              {/* Restaurant */}
              <td>
                <div className="offer-restaurant-cell">
                  {offer.applicableRestaurants?.includes(
                    "All Restaurants"
                  ) ? (
                    <span className="all-restaurants-badge">
                      All Restaurants
                    </span>
                  ) : (
                    <>
                      {offer.applicableRestaurants
                        ?.slice(0, 2)
                        .map((restaurant) => (
                          <span key={restaurant}>
                            {restaurant}
                          </span>
                        ))}

                      {offer.applicableRestaurants?.length > 2 && (
                        <small>
                          +{offer.applicableRestaurants.length - 2} more
                        </small>
                      )}
                    </>
                  )}
                </div>
              </td>

              {/* Usage */}
              <td>
                <div className="offer-usage-cell">
                  <strong>
                    {offer.usedCount || 0} / {offer.usageLimit || "Unlimited"}
                  </strong>

                  {Number(offer.usageLimit) > 0 && (
                    <div className="offer-usage-progress">
                      <span
                        style={{
                          width: `${Math.min(
                            100,
                            ((offer.usedCount || 0) /
                              offer.usageLimit) *
                              100
                          )}%`,
                        }}
                      />
                    </div>
                  )}
                </div>
              </td>

              {/* Validity */}
              <td>
                <div className="offer-validity-cell">
                  <span>{formatDate(offer.startDate)}</span>
                  <small>to {formatDate(offer.expiryDate)}</small>
                </div>
              </td>

              {/* Status */}
              <td>
                <span
                  className={`offer-status-badge ${getStatusClass(
                    offer.status
                  )}`}
                >
                  {offer.status}
                </span>
              </td>

              {/* Actions */}
              <td>
                <div className="offer-action-buttons">
                  <button
                    type="button"
                    className="offer-edit-btn"
                    title="Edit offer"
                    onClick={() => onEdit(offer)}
                  >
                    <Edit size={16} />
                  </button>

                  <button
                    type="button"
                    className="offer-delete-btn"
                    title="Delete offer"
                    onClick={() => onDelete(offer.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
