
import { useState } from "react";
import { QrCode, X } from "lucide-react";

export default function QRCodeModal({
  tables,
  existingCodes,
  onClose,
  onGenerate,
}) {
  const [selectedTable, setSelectedTable] = useState("");

  const availableTables = tables.filter(
    (table) =>
      !existingCodes.some((code) => code.tableId === table.id)
  );

  const handleGenerate = () => {
    const table = availableTables.find(
      (item) => item.id === selectedTable
    );

    if (!table) {
      alert("Please select a table.");
      return;
    }

    onGenerate(table);
  };

  return (
    <div className="qr-modal-overlay" onClick={onClose}>
      <div
        className="qr-create-modal"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="qr-modal-header">
          <div>
            <h2>Generate QR Code</h2>
            <p>Create a menu QR code for a restaurant table.</p>
          </div>

          <button className="qr-close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="qr-form-group">
          <label>Select Table</label>

          <select
            value={selectedTable}
            onChange={(event) => setSelectedTable(event.target.value)}
          >
            <option value="">Choose a table</option>

            {availableTables.map((table) => (
              <option key={table.id} value={table.id}>
                {table.tableNumber} — {table.capacity} Seats
              </option>
            ))}
          </select>

          {availableTables.length === 0 && (
            <p className="qr-empty-note">
              All available tables already have QR codes.
            </p>
          )}
        </div>

        <div className="qr-modal-footer">
          <button className="qr-secondary-btn" onClick={onClose}>
            Cancel
          </button>

          <button
            className="qr-primary-btn"
            onClick={handleGenerate}
            disabled={!selectedTable}
          >
            <QrCode size={17} />
            Generate QR
          </button>
        </div>
      </div>
    </div>
  );
}
