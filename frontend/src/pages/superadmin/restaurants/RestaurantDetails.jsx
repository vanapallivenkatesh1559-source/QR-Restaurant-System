import { useParams, useNavigate } from "react-router-dom";

import { getDemoData } from "../../../demoStore";

export default function RestaurantDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const restaurant = getDemoData("restaurants").find(
    (item) => item.id === id
  );

  if (!restaurant) {
    return (
      <div className="content-card">
        <h1>Restaurant not found</h1>
        <p>This restaurant is not in the local demo data.</p>
        <button
          className="primary-btn"
          onClick={() => navigate("/superadmin/restaurants")}
        >
          Back to Restaurants
        </button>
      </div>
    );
  }

  return (
    <div className="content-card">
      <h1>{restaurant.name}</h1>

      <p>Email: {restaurant.email}</p>
      <p>Phone: {restaurant.phone}</p>
      <p>Address: {restaurant.address}</p>
      <p>City: {restaurant.city}</p>
      <p>Status: {restaurant.status || "active"}</p>

      <button
        className="primary-btn"
        onClick={() => navigate("/superadmin/branches")}
      >
        Manage Branches
      </button>
    </div>
  );
}