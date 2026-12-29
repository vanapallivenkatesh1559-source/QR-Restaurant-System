import { useState } from "react";
import { useNavigate } from "react-router-dom";

import DataTable from "../../components/common/DataTable";
import { getDemoData, saveDemoData } from "../../demoStore";

export default function SubAdmins() {
  const navigate = useNavigate();

  const [admins, setAdmins] = useState(() => getDemoData("subadmins"));
  const [error, setError] = useState("");

  const columns = [
    { key: "name", label: "Name" },
    { key: "email", label: "Email" },
    { key: "restaurantName", label: "Restaurant" },
    { key: "branchName", label: "Branch" },
    {
      key: "status",
      label: "Status",
      render: (item) => (
        <span className={`status-badge ${item.status || "active"}`}>
          {item.status || "active"}
        </span>
      ),
    },
  ];

  const deleteAdmin = (item) => {
    if (!window.confirm("Delete this Sub Admin?")) return;

    try {
      const updatedAdmins = admins.filter((admin) => admin.id !== item.id);
      saveDemoData("subadmins", updatedAdmins);
      setAdmins(updatedAdmins);
      setError("");
    } catch (saveError) {
      setError(saveError.message || "Unable to update local demo data.");
    }
  };

  return (
    <div>
      <div className="page-heading">
        <div>
          <h1>Sub Admins</h1>
          <p>Manage branch administrator accounts.</p>
        </div>

        <button
          className="primary-btn"
          onClick={() => navigate("/superadmin/subadmins/create")}
        >
          + Create Sub Admin
        </button>
      </div>

      {error && <p className="error-message">{error}</p>}

      <div className="content-card">
        <DataTable
          columns={columns}
          data={admins}
          onView={(item) => alert(`Sub Admin: ${item.name}`)}
          onDelete={deleteAdmin}
        />
      </div>
    </div>
  );
}
