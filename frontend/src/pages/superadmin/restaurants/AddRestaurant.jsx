import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { createDemoId, getDemoData, saveDemoData } from "../../../demoStore";

export default function AddRestaurant() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    description: "",
  });

  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    try {
      const restaurants = getDemoData("restaurants");
      saveDemoData("restaurants", [
        ...restaurants,
        { ...form, id: createDemoId(), status: "active" },
      ]);
      navigate("/superadmin/restaurants");
    } catch (error) {
      setError(error.message || "Unable to save the demo restaurant.");
    }
  };

  return (
    <div>
      <div className="page-heading">
        <div>
          <h1>Add Restaurant</h1>
          <p>Register a new restaurant on the platform.</p>
        </div>
      </div>

      <div className="content-card form-card">
        <form onSubmit={handleSubmit} className="admin-form">
          {error && <p className="error-message" role="alert">{error}</p>}

          <label>Restaurant Name</label>
          <input name="name" value={form.name} onChange={handleChange} required />

          <label>Email</label>
          <input name="email" type="email" value={form.email} onChange={handleChange} required />

          <label>Phone Number</label>
          <input name="phone" value={form.phone} onChange={handleChange} required />

          <label>Address</label>
          <textarea name="address" value={form.address} onChange={handleChange} required />

          <label>City</label>
          <input name="city" value={form.city} onChange={handleChange} required />

          <label>Description</label>
          <textarea name="description" value={form.description} onChange={handleChange} />

          <button className="primary-btn">
            Save Restaurant
          </button>
        </form>
      </div>
    </div>
  );
}