
import {
  Clock,
  MapPin,
  CheckCircle2,
  ChefHat,
  Utensils,
  ArrowRight,
} from "lucide-react";

// ==========================================
// ELAPSED ORDER TIME
// ==========================================

function getElapsedTime(createdAt) {
  if (!createdAt) return "Time unavailable";

  const start = new Date(createdAt).getTime();

  if (Number.isNaN(start)) return "Time unavailable";

  const minutes = Math.max(
    0,
    Math.floor((Date.now() - start) / 60000)
  );

  if (minutes < 60) {
    return `${minutes} min ago`;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return `${hours}h ${remainingMinutes}m ago`;
}

// ==========================================
// ORDER STATUS ACTIONS
// ==========================================

const statusActions = {
  Pending: {
    label: "Start Preparing",
    next: "Preparing",
    icon: ChefHat,
  },
  Preparing: {
    label: "Mark as Ready",
    next: "Ready",
    icon: CheckCircle2,
  },
  Ready: {
    label: "Complete Order",
    next: "Completed",
    icon: CheckCircle2,
  },
};

// ==========================================
// KITCHEN ORDER CARD
// ==========================================

export default function KitchenOrderCard({
  order,
  onStatusChange,
  updating = false,
}) {
  if (!order) return null;

  const action = statusActions[order.status];
  const ActionIcon = action?.icon;

  // MongoDB ID is required by the backend PATCH API.
  const mongoOrderId = order.id || order._id;

  const items = Array.isArray(order.items) ? order.items : [];

  const customerName =
    order.customerName ||
    order.customer?.name ||
    "Guest";

  const restaurantName =
    order.restaurantName ||
    order.restaurant?.name ||
    "Restaurant";

  const branchName =
    order.branchName ||
    order.branch?.name ||
    "Branch";

  // ========================================
  // HANDLE STATUS UPDATE
  // ========================================

  const handleStatusChange = () => {
    if (
      !mongoOrderId ||
      !action ||
      updating ||
      typeof onStatusChange !== "function"
    ) {
      return;
    }

    onStatusChange(mongoOrderId, action.next);
  };

  return (
    <article
      className={`kitchen-order-card status-${String(
        order.status || "unknown"
      ).toLowerCase()}`}
    >
      {/* ORDER HEADER */}

      <div className="kitchen-card-header">
        <div>
          <span className="kitchen-order-label">
            ORDER ID
          </span>

          <h3>{order.orderId || "Order"}</h3>
        </div>

        <span
          className={`kitchen-status status-badge-${String(
            order.status || "unknown"
          ).toLowerCase()}`}
        >
          {order.status || "Unknown"}
        </span>
      </div>

      {/* ORDER INFORMATION */}

      <div className="kitchen-order-info">
        <div>
          <MapPin size={15} />

          <span>
            Table {order.tableNumber || order.table || "N/A"}
          </span>
        </div>

        <div>
          <Clock size={15} />

          <span>
            {getElapsedTime(order.createdAt || order.date)}
          </span>
        </div>
      </div>

      {/* RESTAURANT INFORMATION */}

      <div className="kitchen-restaurant-info">
        <strong>{restaurantName}</strong>
        <span>{branchName}</span>
      </div>

      {/* ORDER ITEMS HEADING */}

      <div className="kitchen-items-heading">
        <Utensils size={16} />

        <strong>Order Items</strong>

        <span>
          {items.length} items
        </span>
      </div>

      {/* ORDER ITEMS */}

      <div className="kitchen-items-list">
        {items.length > 0 ? (
          items.map((item, index) => {
            const itemName =
              item.name ||
              item.menuItem?.name ||
              item.foodName ||
              "Food item";

            return (
              <div
                className="kitchen-item"
                key={item._id || item.id || index}
              >
                <div className="kitchen-item-name">
                  <span className="kitchen-item-quantity">
                    {item.quantity || 1}x
                  </span>

                  <span>{itemName}</span>
                </div>

                {item.specialInstructions && (
                  <p className="kitchen-item-note">
                    Note: {item.specialInstructions}
                  </p>
                )}
              </div>
            );
          })
        ) : (
          <p className="kitchen-empty-items">
            No food items available.
          </p>
        )}
      </div>

      {/* SPECIAL INSTRUCTIONS */}

      {order.specialInstructions && (
        <div className="kitchen-special-note">
          <strong>Special Instructions</strong>

          <p>{order.specialInstructions}</p>
        </div>
      )}

      {/* CARD FOOTER */}

      <div className="kitchen-card-footer">
        <div className="kitchen-customer">
          <span>Customer</span>

          <strong>{customerName}</strong>
        </div>

        {action ? (
          <button
            type="button"
            className={`kitchen-action-btn action-${action.next.toLowerCase()}`}
            onClick={handleStatusChange}
            disabled={updating || !mongoOrderId}
          >
            <ActionIcon size={16} />

            {updating ? "Updating..." : action.label}

            {!updating && (
              <ArrowRight size={15} />
            )}
          </button>
        ) : (
          <span className="kitchen-completed-label">
            <CheckCircle2 size={16} />

            Order Completed
          </span>
        )}
      </div>
    </article>
  );
}
