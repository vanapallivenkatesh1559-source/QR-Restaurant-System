import { X, Users, Armchair, CalendarDays } from "lucide-react";

export default function TableDetails({ table, onClose, onEdit }) {
  if (!table) return null;

  return (
    <div className="tm-overlay" onMouseDown={onClose}>
      <div className="tm-modal tm-details-modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="tm-modal-header">
          <div>
            <span className="tm-eyebrow">TABLE INFORMATION</span>
            <h2>{table.tableName}</h2>
            <p>{table.tableNumber}</p>
          </div>

          <button className="tm-icon-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="tm-detail-grid">
          <div className="tm-detail-item">
            <Users size={19} />
            <div>
              <span>Seating Capacity</span>
              <strong>{table.capacity} Persons</strong>
            </div>
          </div>

          <div className="tm-detail-item">
            <Armchair size={19} />
            <div>
              <span>Table Type</span>
              <strong>{table.type}</strong>
            </div>
          </div>

          <div className="tm-detail-item">
            <Armchair size={19} />
            <div>
              <span>Section</span>
              <strong>{table.section || "Main Hall"}</strong>
            </div>
          </div>

          <div className="tm-detail-item">
            <CalendarDays size={19} />
            <div>
              <span>Created On</span>
              <strong>
                {table.createdAt
                  ? new Date(table.createdAt).toLocaleDateString()
                  : "—"}
              </strong>
            </div>
          </div>

          <div className="tm-detail-item">
            <div>
              <span>Current Status</span>
              <strong>
                <span className={`tm-status ${table.status.toLowerCase()}`}>
                  {table.status}
                </span>
              </strong>
            </div>
          </div>
        </div>

        <div className="tm-description">
          <span>Description</span>
          <p>{table.description || "No description added."}</p>
        </div>

        <div className="tm-modal-actions">
          <button className="tm-btn tm-btn-light" onClick={onClose}>
            Close
          </button>
          <button className="tm-btn tm-btn-primary" onClick={() => onEdit(table)}>
            Edit Table
          </button>
        </div>
      </div>
    </div>
  );
}