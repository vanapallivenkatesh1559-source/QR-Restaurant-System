
import { useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Download, Printer, X } from "lucide-react";
import { getCustomerMenuUrl } from "../../services/qrCodeService";

export default function QRCodePreview({ qr, onClose }) {
  const qrRef = useRef(null);

  if (!qr) return null;

  const menuUrl = getCustomerMenuUrl(qr);

  // Download QR Code
  const downloadQr = () => {
    const svg = qrRef.current?.querySelector("svg");

    if (!svg) return;

    const svgMarkup = new XMLSerializer().serializeToString(svg);

    const blob = new Blob([svgMarkup], {
      type: "image/svg+xml;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `${qr.tableNumber}-QR-Code.svg`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  // Print QR Code
  const printQr = () => {
    const svg = qrRef.current?.querySelector("svg");

    if (!svg) return;

    const printWindow = window.open(
      "",
      "_blank",
      "width=500,height=600"
    );

    if (!printWindow) {
      alert("Please allow pop-ups to print the QR code.");
      return;
    }

    const svgMarkup = new XMLSerializer().serializeToString(svg);

    printWindow.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>${qr.tableNumber} QR Code</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              text-align: center;
              padding: 32px;
            }

            svg {
              width: 240px;
              height: 240px;
            }

            p {
              margin-top: 15px;
            }
          </style>
        </head>

        <body>
          <h2>Restaurant Menu</h2>
          <h3>${qr.tableNumber}</h3>

          ${svgMarkup}

          <p>Scan to view the menu and order food.</p>
        </body>
      </html>
    `);

    printWindow.document.close();

    printWindow.onload = () => {
      printWindow.print();
    };
  };

  return (
    <div
      className="qr-modal-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        className="qr-preview-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="qr-preview-title"
      >
        {/* Header */}
        <div className="qr-modal-header">
          <div>
            <h2 id="qr-preview-title">
              Table QR Code
            </h2>

            <p>
              {qr.tableNumber} · {qr.capacity} seats
            </p>
          </div>

          <button
            type="button"
            className="qr-close-btn"
            onClick={onClose}
            aria-label="Close QR preview"
          >
            <X size={20} />
          </button>
        </div>

        {/* QR Code */}
        <div className="qr-preview-content">
          <div
            className="qr-preview-code"
            ref={qrRef}
          >
            <QRCodeSVG
              value={menuUrl}
              size={240}
              level="H"
              includeMargin
            />
          </div>

          <h3>{qr.tableNumber}</h3>

          <p>
            Scan this QR code to open the restaurant menu.
          </p>

          <div className="qr-preview-url">
            <strong>Customer Menu URL</strong>
            <small>{menuUrl}</small>
          </div>
        </div>

        {/* Actions */}
        <div className="qr-preview-actions">
          <button
            type="button"
            className="qr-secondary-btn"
            onClick={printQr}
          >
            <Printer size={16} />
            Print
          </button>

          <button
            type="button"
            className="qr-primary-btn"
            onClick={downloadQr}
          >
            <Download size={16} />
            Download
          </button>
        </div>
      </section>
    </div>
  );
}
