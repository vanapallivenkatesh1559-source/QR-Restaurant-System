import { useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Download, Printer, X } from "lucide-react";
import { getCustomerMenuUrl } from "../../../services/qrCodeService";

export default function QRCodeModal({ table, onClose }) {
  const qrRef = useRef(null);

  if (!table) return null;

  const menuUrl = getCustomerMenuUrl(table);

  const downloadQR = () => {
    const svg = qrRef.current?.querySelector("svg");
    if (!svg) return;

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svg);
    const blob = new Blob([svgString], {
      type: "image/svg+xml;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `${table.tableNumber}-QR-Code.svg`;
    link.click();

    URL.revokeObjectURL(url);
  };

  const printQR = () => {
    const svg = qrRef.current?.querySelector("svg");
    if (!svg) return;

    const printWindow = window.open("", "_blank", "width=500,height=600");
    if (!printWindow) return;

    const svgMarkup = new XMLSerializer().serializeToString(svg);

    printWindow.document.write(`
      <html>
        <head>
          <title>${table.tableNumber} QR Code</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              text-align: center;
              padding: 35px;
            }
            svg { width: 250px; height: 250px; }
          </style>
        </head>
        <body>
          <h2>${table.tableName}</h2>
          <h3>${table.tableNumber}</h3>
          ${svgMarkup}
          <p>Scan to view the menu</p>
          <script>
            window.onload = () => {
              window.print();
              window.onafterprint = () => window.close();
            };
          </script>
        </body>
      </html>
    `);

    printWindow.document.close();
  };

  return (
    <div className="tm-overlay" onMouseDown={onClose}>
      <div className="tm-modal tm-qr-modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="tm-modal-header">
          <div>
            <h2>Table QR Code</h2>
            <p>
              {table.tableName} · {table.tableNumber}
            </p>
          </div>

          <button className="tm-icon-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="tm-qr-content">
          <div className="tm-qr-box" ref={qrRef}>
            <QRCodeSVG value={menuUrl} size={220} level="H" includeMargin />
          </div>

          <h3>{table.tableName}</h3>
          <p>Scan this QR code to view the restaurant menu.</p>
          <small>{menuUrl}</small>
        </div>

        <div className="tm-modal-actions">
          <button className="tm-btn tm-btn-light" onClick={printQR}>
            <Printer size={17} /> Print QR
          </button>

          <button className="tm-btn tm-btn-primary" onClick={downloadQR}>
            <Download size={17} /> Download QR
          </button>
        </div>
      </div>
    </div>
  );
}