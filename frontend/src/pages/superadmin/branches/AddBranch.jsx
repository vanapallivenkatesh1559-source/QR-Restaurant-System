import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  createDemoId,
  getDemoData,
  saveDemoData,
} from "../../../demoStore";

export default function AddBranch() {
  const navigate = useNavigate();

  const [restaurants] = useState(() => getDemoData("restaurants"));

  const [form, setForm] = useState({
    restaurantId: "",
    name: "",
    phone: "",
    address: "",
    city: "",
  });

  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const submit = (e) => {
    e.preventDefault();

    const selected = restaurants.find(
      (restaurant) => restaurant.id === form.restaurantId
    );

    if (!selected) {
      setError("Please select a restaurant.");
      return;
    }

    try {
      const branches = getDemoData("branches");
      saveDemoData("branches", [
        ...branches,
        {
          ...form,
          id: createDemoId(),
          restaurantName: selected.name,
          status: "active",
        },
      ]);
      navigate("/superadmin/branches");
    } catch (saveError) {
      setError(saveError.message || "Unable to save the demo branch.");
    }
  };

  return (
    <div>
      <div className="page-heading">
        <div>
          <h1>Add Branch</h1>
          <p>Create a new branch under a restaurant.</p>
        </div>
      </div>

      <div className="content-card form-card">
        <form className="admin-form" onSubmit={submit}>
          {error && <p className="error-message" role="alert">{error}</p>}

          <label>Select Restaurant</label>

          <select
            name="restaurantId"
            value={form.restaurantId}
            onChange={handleChange}
            required
          >
            <option value="">Choose Restaurant</option>

            {restaurants.map((restaurant) => (
              <option key={restaurant.id} value={restaurant.id}>
                {restaurant.name}
              </option>
            ))}
          </select>

          {restaurants.length === 0 && (
            <p className="error-message">
              Add a restaurant before creating a branch.
            </p>
          )}

          <label>Branch Name</label>
          <input name="name" value={form.name} onChange={handleChange} required />

          <label>Phone</label>
          <input name="phone" value={form.phone} onChange={handleChange} required />

          <label>Address</label>
          <textarea name="address" value={form.address} onChange={handleChange} required />

          <label>City</label>
          <input name="city" value={form.city} onChange={handleChange} required />

          <button className="primary-btn">
            Save Branch
          </button>
        </form>
      </div>
    </div>
  );
}