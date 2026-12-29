import { useNavigate, useParams } from "react-router-dom";

import { getDemoData } from "../../../demoStore";

export default function BranchDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const branch = getDemoData("branches").find((item) => item.id === id);

  if (!branch) {
    return (
      <div className="content-card">
        <h1>Branch not found</h1>
        <p>This branch is not in the local demo data.</p>
        <button
          className="primary-btn"
          onClick={() => navigate("/superadmin/branches")}
        >
          Back to Branches
        </button>
      </div>
    );
  }

  return (
    <div className="content-card">
      <h1>{branch.name}</h1>

      <p>Restaurant: {branch.restaurantName}</p>
      <p>City: {branch.city}</p>
      <p>Phone: {branch.phone}</p>
      <p>Address: {branch.address}</p>
      <p>Status: {branch.status || "active"}</p>
    </div>
  );
}