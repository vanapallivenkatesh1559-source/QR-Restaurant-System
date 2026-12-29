import { useState } from "react";
import { useNavigate } from "react-router-dom";

import DataTable from "../../../components/common/DataTable";
import {
  getDemoData,
  saveDemoCollections,
} from "../../../demoStore";

export default function Branches() {
  const navigate = useNavigate();

  const [branches, setBranches] = useState(() => getDemoData("branches"));
  const [error, setError] = useState("");

  const columns = [
    { key: "name", label: "Branch Name" },
    { key: "restaurantName", label: "Restaurant" },
    { key: "city", label: "City" },
    { key: "phone", label: "Phone" },
  ];

  const deleteBranch = (item) => {
    if (!window.confirm("Delete this branch?")) return;

    try {
      const updatedBranches = branches.filter(
        (branch) => branch.id !== item.id
      );
      const updatedAdmins = getDemoData("subadmins").filter(
        (admin) => admin.branchId !== item.id
      );
      saveDemoCollections({
        branches: updatedBranches,
        subadmins: updatedAdmins,
      });
      setBranches(updatedBranches);
      setError("");
    } catch (saveError) {
      setError(saveError.message || "Unable to update local demo data.");
    }
  };

  return (
    <div>
      <div className="page-heading">
        <div>
          <h1>Branches</h1>
          <p>Manage restaurant locations.</p>
        </div>

        <button
          className="primary-btn"
          onClick={() => navigate("/superadmin/branches/add")}
        >
          + Add Branch
        </button>
      </div>

      {error && <p className="error-message" role="alert">{error}</p>}

      <div className="content-card">
        <DataTable
          columns={columns}
          data={branches}
          onView={(item) =>
            navigate(`/superadmin/branches/${item.id}`)
          }
          onDelete={deleteBranch}
        />
      </div>
    </div>
  );
}