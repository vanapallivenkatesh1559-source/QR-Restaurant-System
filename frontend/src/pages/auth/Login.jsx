
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Utensils,
  Mail,
  Lock,
  ShieldCheck,
  Users,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import "./Login.css";

// Production API configuration
const configuredApiUrl = (
  import.meta.env.VITE_API_URL ||
  "https://qr-restaurant-system-56u5.onrender.com"
).replace(/\/+$/, "");

const API_BASE_URL = configuredApiUrl.endsWith("/api")
  ? configuredApiUrl
  : `${configuredApiUrl}/api`;

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [role, setRole] = useState("sub_admin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSubmitting(true);

    const isSuperAdmin = role === "super_admin";

    const endpoint = isSuperAdmin
      ? "/super-admin/login"
      : "/sub-admins/login";

    try {
      console.log("Connecting to login API:", API_BASE_URL);

      const response = await fetch(
        `${API_BASE_URL}${endpoint}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email.trim(),
            password,
          }),
        }
      );

      let result;

      try {
        result = await response.json();
      } catch {
        throw new Error(
          `Server returned an invalid response (${response.status}).`
        );
      }

      console.log("Authentication response:", {
        status: response.status,
        success: result.success,
        message: result.message,
        hasToken: Boolean(result.token),
        role,
      });

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Login failed. Please check your credentials."
        );
      }

      if (!result.token) {
        throw new Error(
          "Authentication token was not returned by the server."
        );
      }

      const userData = isSuperAdmin
        ? result.admin
        : result.subAdmin;

      if (!userData) {
        throw new Error(
          "User details were not returned by the server."
        );
      }

      const normalizedUser = {
        ...userData,
        role,
      };

      login(normalizedUser, result.token);

      navigate(
        isSuperAdmin
          ? "/superadmin/dashboard"
          : "/subadmin/dashboard",
        { replace: true }
      );

    } catch (err) {
      console.error("Login Error:", err);

      if (err instanceof TypeError) {
        setError(
          "Unable to connect to the server. Please check your API URL, backend status, and CORS settings."
        );
      } else {
        setError(
          err.message || "Unable to log in. Please try again."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      {/* Left Visual Section */}
      <section className="login-visual">
        <div className="login-brand">
          <span className="login-brand-icon">
            <Utensils size={22} />
          </span>

          <span>
            Restaurant
            <span className="login-brand-accent">OS</span>
          </span>
        </div>

        <div className="login-visual-copy">
          <div className="login-kicker">
            <span />
            BUILT FOR RESTAURANT TEAMS
          </div>

          <h1>
            Great service
            <br />
            <span>starts here.</span>
          </h1>

          <p>
            Manage orders, menus, customers and your restaurant operations.
          </p>

          <div className="login-visual-note">
            <span>✓</span>
            Operations, made simpler
          </div>
        </div>

        <div className="login-visual-footer">
          RESTAURANT MANAGEMENT PLATFORM
          <span>•</span>
          MADE FOR SERVICE
        </div>
      </section>

      {/* Right Login Section */}
      <main className="login-panel">
        <div className="login-card">
          <div className="login-logo">
            <div className="login-icon">
              <Utensils size={20} />
            </div>

            <span>RESTAURANT OS PORTAL</span>
          </div>

          <div className="login-heading">
            <h2>Welcome back</h2>

            <p className="login-description">
              Select your account type and sign in.
            </p>
          </div>

          {/* Account Type Selection */}
          <div className="login-role-selection">
            <button
              type="button"
              className={`login-role-option ${
                role === "super_admin" ? "active" : ""
              }`}
              onClick={() => {
                setRole("super_admin");
                setError("");
              }}
            >
              <ShieldCheck size={19} />
              <span>Super Admin</span>
            </button>

            <button
              type="button"
              className={`login-role-option ${
                role === "sub_admin" ? "active" : ""
              }`}
              onClick={() => {
                setRole("sub_admin");
                setError("");
              }}
            >
              <Users size={19} />
              <span>Sub Admin</span>
            </button>
          </div>

          <div className="login-heading">
            <p className="login-description">
              Sign in with your{" "}
              {isSuperAdminLabel(role)} credentials.
            </p>
          </div>

          {/* Login Form */}
          <form
            className="login-form"
            onSubmit={handleSubmit}
          >
            <div className="login-field">
              <label htmlFor="email">
                Email address
              </label>

              <div className="login-input">
                <Mail size={18} />

                <input
                  id="email"
                  type="email"
                  placeholder="you@restaurant.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div className="login-field">
              <label htmlFor="password">
                Password
              </label>

              <div className="login-input">
                <Lock size={18} />

                <input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div
                className="login-error"
                role="alert"
              >
                {error}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              className="login-submit"
              disabled={submitting}
            >
              {submitting
                ? "Signing in..."
                : "Sign In"}
            </button>
          </form>

          <div className="login-footer">
            Secure {isSuperAdminLabel(role)} Authentication
          </div>
        </div>
      </main>
    </div>
  );
}

function isSuperAdminLabel(role) {
  return role === "super_admin"
    ? "Super Admin"
    : "Sub Admin";
}
