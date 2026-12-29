import { useState } from "react";
import { useNavigate } from "react-router-dom";

import DataTable from "../../../components/common/DataTable";
import {
  getDemoData,
  saveDemoCollections,
} from "../../../demoStore";

export default function Restaurants() {
  const navigate = useNavigate();

  const [restaurants, setRestaurants] = useState(() =>
    getDemoData("restaurants")
  );
  const [error, setError] = useState("");

  const deleteRestaurant = (item) => {
    if (!window.confirm(`Delete ${item.name}?`)) return;

    try {
      const updatedRestaurants = restaurants.filter(
        (restaurant) => restaurant.id !== item.id
      );
      const updatedBranches = getDemoData("branches").filter(
        (branch) => branch.restaurantId !== item.id
      );
      const updatedAdmins = getDemoData("subadmins").filter(
        (admin) => admin.restaurantId !== item.id
      );
      saveDemoCollections({
        restaurants: updatedRestaurants,
        branches: updatedBranches,
        subadmins: updatedAdmins,
      });
      setRestaurants(updatedRestaurants);
      setError("");
    } catch (saveError) {
      setError(saveError.message || "Unable to update local demo data.");
    }
  };

  const columns = [
    { key: "name", label: "Restaurant Name" },
    { key: "email", label: "Email" },
    { key: "phone", label: "Phone" },
    {
      key: "status",
      label: "Status",
      render: (item) => (
        <span className={`status-badge ${item.status}`}>
          {item.status || "active"}
        </span>
      ),
    },
  ];

  return (
    <div>
      <div className="page-heading">
        <div>
          <h1>Restaurants</h1>
          <p>Manage all registered restaurants.</p>
        </div>

        <button
          className="primary-btn"
          onClick={() => navigate("/superadmin/restaurants/add")}
        >
          + Add Restaurant
        </button>
      </div>

      {error && <p className="error-message">{error}</p>}

      <div className="content-card">
        <DataTable
          columns={columns}
          data={restaurants}
          onView={(item) =>
            navigate(`/superadmin/restaurants/${item.id}`)
          }
          onDelete={deleteRestaurant}
        />
      </div>
    </div>
  );
}