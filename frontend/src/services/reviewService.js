const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
)
  .replace(/\/+$/, "")
  .replace(/\/api$/i, "");

const getRole = () => {
  let user;

  try {
    user = JSON.parse(
      localStorage.getItem("restaurantos.user") || "null"
    );
  } catch {
    throw new Error("Invalid user session. Please log in again.");
  }

  if (!["super_admin", "sub_admin"].includes(user?.role)) {
    throw new Error("You are not authorized to manage reviews.");
  }

  return user.role;
};

const getToken = () => {
  const token = localStorage.getItem("restaurantos.token");

  if (!token) {
    throw new Error("Authentication token not found. Please log in again.");
  }

  return token;
};

const parseResponse = async (response) => {
  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error(`Invalid server response (${response.status}).`);
  }

  if (!response.ok || !data.success) {
    throw new Error(data.message || `Request failed (${response.status}).`);
  }

  return data;
};

const request = async (path, { authenticated = false, ...options } = {}) => {
  const response = await fetch(`${API_BASE_URL}/api/reviews${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(authenticated
        ? { Authorization: `Bearer ${getToken()}` }
        : {}),
      ...(options.headers || {}),
    },
  });

  return parseResponse(response);
};

const getScopedPath = () =>
  getRole() === "super_admin" ? "/super-admin" : "/restaurant";

export const getReviews = async () => {
  try {
    const data = await request(getScopedPath(), {
      method: "GET",
      authenticated: true,
    });

    if (!Array.isArray(data.reviews)) {
      throw new Error("Invalid reviews response from server.");
    }

    return data.reviews;
  } catch (error) {
    console.error("Get Reviews API Error:", error);
    throw error;
  }
};

export const submitReview = async (reviewData) => {
  try {
    return await request("/", {
      method: "POST",
      body: JSON.stringify(reviewData),
    });
  } catch (error) {
    console.error("Submit Review API Error:", error);
    throw error;
  }
};

export const updateReview = async (id, updates) => {
  try {
    if (!id || !["Published", "Hidden", "Flagged"].includes(updates.status)) {
      throw new Error("A valid review ID and status are required.");
    }

    const data = await request(
      `${getScopedPath()}/${encodeURIComponent(id)}/status`,
      {
        method: "PATCH",
        authenticated: true,
        body: JSON.stringify({ status: updates.status }),
      }
    );

    return data.review;
  } catch (error) {
    console.error("Update Review API Error:", error);
    throw error;
  }
};

export const deleteReview = async (id) => {
  try {
    if (!id) {
      throw new Error("Review ID is required.");
    }

    await request(
      `${getScopedPath()}/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        authenticated: true,
      }
    );
  } catch (error) {
    console.error("Delete Review API Error:", error);
    throw error;
  }
};
