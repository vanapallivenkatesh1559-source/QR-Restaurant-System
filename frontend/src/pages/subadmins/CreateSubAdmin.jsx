
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { getRestaurants } from "../../services/restaurantService";
import { createSubAdmin } from "../../services/subAdminService";

export default function CreateSubAdmin() {
  const navigate = useNavigate();

  const [restaurants, setRestaurants] = useState([]);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    restaurant: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // LOAD RESTAURANTS FROM MONGODB
  useEffect(() => {
    const loadRestaurants = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getRestaurants();

        setRestaurants(data);
      } catch (err) {
        setError(err.message || "Failed to load restaurants.");
      } finally {
        setLoading(false);
      }
    };

    loadRestaurants();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // CREATE SUB ADMIN
  const submit = async (e) => {
    e.preventDefault();

    setError("");

    if (!form.name.trim()) {
      setError("Please enter the Sub Admin name.");
      return;
    }

    if (!form.email.trim()) {
      setError("Please enter an email address.");
      return;
    }

    if (!form.phone.trim()) {
      setError("Please enter a phone number.");
      return;
    }

    if (form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (!form.restaurant) {
      setError("Please select a restaurant.");
      return;
    }

    try {
      setSaving(true);

      await createSubAdmin({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        password: form.password,
        restaurant: form.restaurant,
      });

      navigate("/superadmin/subadmins", {
        replace: true,
      });
    } catch (err) {
      setError(err.message || "Unable to create Sub Admin.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-heading">
        <div>
          <h1>Create Sub Admin</h1>
          <p>Create a Sub Admin account and assign a restaurant.</p>
        </div>
      </div>

      <div className="content-card form-card">
        <form className="admin-form" onSubmit={submit}>
          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}

          <label htmlFor="name">Full Name</label>
          <input
            id="name"
            name="name"
            type="text"
            placeholder="Enter full name"
            value={form.name}
            onChange={handleChange}
            required
          />

          <label htmlFor="email">Email Address</label>
          <input
            id="email"
            name="email"
            type="email"
            placeholder="Enter email address"
            value={form.email}
            onChange={handleChange}
            required
          />

          <label htmlFor="phone">Phone Number</label>
          <input
            id="phone"
            name="phone"
            type="tel"
            placeholder="Enter phone number"
            value={form.phone}
            onChange={handleChange}
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            placeholder="Minimum 8 characters"
            value={form.password}
            onChange={handleChange}
            minLength={8}
            required
          />

          <label htmlFor="restaurant">Select Restaurant</label>

          <select
            id="restaurant"
            name="restaurant"
            value={form.restaurant}
            onChange={handleChange}
            disabled={loading || restaurants.length === 0}
            required
          >
            <option value="">
              {loading
                ? "Loading restaurants..."
                : "Select Restaurant"}
            </option>

            {restaurants.map((restaurant) => {
              const id = restaurant._id || restaurant.id;
              const name =
                restaurant.restaurantName ||
                restaurant.name ||
                "Unnamed Restaurant";

              return (
                <option key={id} value={id}>
                  {name}
                </option>
              );
            })}
          </select>

          {!loading && restaurants.length === 0 && (
            <p className="error-message">
              No restaurants found. Add an active restaurant first.
            </p>
          )}

          <button
            type="submit"
            className="primary-btn"
            disabled={saving || loading || restaurants.length === 0}
          >
            {saving ? "Creating Sub Admin..." : "Save Sub Admin"}
          </button>

          <button
            type="button"
            className="secondary-btn"
            onClick={() => navigate("/superadmin/subadmins")}
            disabled={saving}
          >
            Cancel
          </button>
        </form>
      </div>
    </div>
  );
}
