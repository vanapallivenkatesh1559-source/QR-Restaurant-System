
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  QrCode,
  Plus,
  Search,
  RefreshCw,
  Eye,
  Power,
  Trash2,
  Layers,
  BarChart3,
  CheckCircle2,
  ScanLine,
} from "lucide-react";

import {
  getAvailableTables,
  getQrCodes,
  createQrCode,
  updateQrStatus,
  regenerateQrCode,
  deleteQrCode,
} from "../../services/qrCodeService";
import { getRestaurants } from "../../services/restaurantService";
import { useAuth } from "../../context/AuthContext";

import QRCodeModal from "./QRCodeModal";
import QRCodePreview from "./QRCodePreview";

import "../../styles/QRCodeManagement.css";

export default function QRCodeManagement() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "super_admin";
  const [tables, setTables] = useState([]);
  const [qrCodes, setQrCodes] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState("");
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showGenerate, setShowGenerate] = useState(false);
  const [selectedQR, setSelectedQR] = useState(null);

  const loadData = useCallback(async () => {
    if (isSuperAdmin && !selectedRestaurantId) {
      setTables([]);
      setQrCodes([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setPageError("");

    try {
      const restaurantId = isSuperAdmin ? selectedRestaurantId : "";
      const [tableList, qrList] = await Promise.all([
        getAvailableTables(restaurantId),
        getQrCodes(restaurantId),
      ]);
      setTables(tableList);
      setQrCodes(qrList);
    } catch (error) {
      console.error("QR management loading error:", error);
      setTables([]);
      setQrCodes([]);
      setPageError(error.message || "Unable to load QR codes.");
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin, selectedRestaurantId]);

  useEffect(() => {
    if (!isSuperAdmin) return undefined;

    let isMounted = true;
    getRestaurants()
      .then((data) => {
        if (!isMounted) return;
        const restaurantList = Array.isArray(data) ? data : [];
        setRestaurants(restaurantList);
        setSelectedRestaurantId((currentId) =>
          currentId ||
          String(restaurantList[0]?._id || restaurantList[0]?.id || "")
        );
      })
      .catch((error) => {
        if (isMounted) {
          setPageError(error.message || "Unable to load restaurants.");
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isSuperAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const restaurantOptions = useMemo(() => {
    const nameCounts = new Map();
    restaurants.forEach((restaurant) => {
      const name = (restaurant.restaurantName || restaurant.name || "")
        .trim();
      const normalizedName = name.toLowerCase();
      nameCounts.set(normalizedName, (nameCounts.get(normalizedName) || 0) + 1);
    });

    return restaurants.map((restaurant) => {
      const id = String(restaurant._id || restaurant.id || "");
      const name = restaurant.restaurantName || restaurant.name || "Unnamed restaurant";
      const isDuplicateName =
        nameCounts.get(name.trim().toLowerCase()) > 1;

      return {
        id,
        label: isDuplicateName ? `${name} (…${id.slice(-6)})` : name,
      };
    });
  }, [restaurants]);

  const stats = useMemo(() => ({
    total: qrCodes.length,
    active: qrCodes.filter((qr) => qr.status === "Active").length,
    inactive: qrCodes.filter((qr) => qr.status === "Inactive").length,
  }), [qrCodes]);

  const qrReadiness = useMemo(() => {
    const activeTableIds = new Set(
      qrCodes
        .filter((qr) => qr.status === "Active")
        .map((qr) => String(qr.tableId))
    );
    const coveredTables = tables.filter((table) =>
      activeTableIds.has(String(table.id))
    ).length;

    return {
      activeRate: stats.total
        ? Math.round((stats.active / stats.total) * 100)
        : 0,
      tableCoverage: tables.length
        ? Math.round((coveredTables / tables.length) * 100)
        : 0,
      coveredTables,
      eligibleTables: tables.length,
    };
  }, [qrCodes, stats.active, stats.total, tables]);

  const filteredCodes = qrCodes.filter((qr) => {
    const matchesSearch = qr.tableNumber
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesFilter =
      filter === "All" || qr.status === filter;

    return matchesSearch && matchesFilter;
  });

  const handleGenerate = async (table) => {
    try {
      await createQrCode(
        table,
        isSuperAdmin ? selectedRestaurantId : ""
      );
      await loadData();
      setShowGenerate(false);
    } catch (error) {
      alert(error.message || "Unable to generate QR code.");
    }
  };

  const handleBulkGenerate = async () => {
    const missingTables = tables.filter(
      (table) =>
        !qrCodes.some((qr) => qr.tableId === table.id)
    );

    if (missingTables.length === 0) {
      alert("All tables already have QR codes.");
      return;
    }

    try {
      const restaurantId = isSuperAdmin ? selectedRestaurantId : "";
      const results = await Promise.allSettled(
        missingTables.map((table) => createQrCode(table, restaurantId))
      );
      await loadData();
      const failures = results.filter(
        (result) => result.status === "rejected"
      );

      if (failures.length) {
        const successfulCount = results.length - failures.length;
        alert(
          `${successfulCount} QR codes generated; ${failures.length} failed. ${
            failures[0].reason?.message || "Check the table records and try again."
          }`
        );
        return;
      }

      alert(`${results.length} QR codes generated successfully.`);
    } catch (error) {
      alert(error.message || "Unable to generate all QR codes.");
    }
  };

  const handleToggleStatus = async (qr) => {
    const nextStatus =
      qr.status === "Active" ? "Inactive" : "Active";

    try {
      await updateQrStatus(
        qr.id,
        nextStatus,
        isSuperAdmin ? selectedRestaurantId : ""
      );
      await loadData();
    } catch (error) {
      alert(error.message || "Unable to update QR code status.");
    }
  };

  const handleRegenerate = async (qr) => {
    const confirmed = window.confirm(
      `Regenerate QR code for ${qr.tableNumber}? The old QR link will stop working.`
    );

    if (!confirmed) return;

    try {
      const updated = await regenerateQrCode(
        qr,
        isSuperAdmin ? selectedRestaurantId : ""
      );
      await loadData();
      setSelectedQR(updated);
    } catch (error) {
      alert(error.message || "Unable to regenerate QR code.");
    }
  };

  const handleDelete = async (qr) => {
    const confirmed = window.confirm(
      `Delete QR code for ${qr.tableNumber}?`
    );

    if (!confirmed) return;

    try {
      await deleteQrCode(
        qr.id,
        isSuperAdmin ? selectedRestaurantId : ""
      );
      await loadData();
      if (selectedQR?.id === qr.id) {
        setSelectedQR(null);
      }
    } catch (error) {
      alert(error.message || "Unable to delete QR code.");
    }
  };

  return (
    <div className="qr-management-page">
      {/* Page Heading */}
      <div className="qr-page-heading">
        <div>
          <div className="qr-heading-label">
            {isSuperAdmin ? "SUPER ADMIN" : "SUB ADMIN"} / QR MANAGEMENT
          </div>

          <h1>QR Code Management</h1>

          <p>
            Generate, organize and manage restaurant table QR codes.
          </p>
        </div>

        <div className="qr-heading-actions">
          <button
            className="qr-secondary-btn"
            onClick={handleBulkGenerate}
            disabled={
              loading || (isSuperAdmin && !selectedRestaurantId)
            }
          >
            <Layers size={17} />
            Generate All
          </button>

          <button
            className="qr-primary-btn"
            onClick={() => setShowGenerate(true)}
            disabled={
              loading || (isSuperAdmin && !selectedRestaurantId)
            }
          >
            <Plus size={18} />
            Generate QR
          </button>
        </div>
      </div>

      {pageError && (
        <p role="alert" style={{ color: "#b42318" }}>
          {pageError}
        </p>
      )}

      {/* Statistics */}
      <div className="qr-stats-grid">
        <div className="qr-stat-card">
          <div className="qr-stat-icon purple">
            <QrCode size={22} />
          </div>
          <div>
            <span>Total QR Codes</span>
            <h2>{stats.total}</h2>
            <small>Generated for tables</small>
          </div>
        </div>

        <div className="qr-stat-card">
          <div className="qr-stat-icon green">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <span>Active QR Codes</span>
            <h2>{stats.active}</h2>
            <small>Available for scanning</small>
          </div>
        </div>

        <div className="qr-stat-card">
          <div className="qr-stat-icon orange">
            <Power size={22} />
          </div>
          <div>
            <span>Inactive QR Codes</span>
            <h2>{stats.inactive}</h2>
            <small>Currently disabled</small>
          </div>
        </div>

        <div className="qr-stat-card">
          <div className="qr-stat-icon blue">
            <ScanLine size={22} />
          </div>
          <div>
            <span>Scan tracking</span>
            <h2>Not tracked</h2>
            <small>Analytics are not configured</small>
          </div>
        </div>
      </div>

      {/* QR Code Table */}
      <div className="qr-workspace">
      <div className="qr-content-card">
        <div className="qr-table-heading">
          <div className="qr-table-heading-title">
            <span className="qr-table-heading-icon" aria-hidden="true">
              <BarChart3 size={20} />
            </span>
            <div>
            <h2>Restaurant Table QR Codes</h2>
            <p>View and manage generated table QR codes.</p>
            </div>
          </div>

          <div className="qr-table-count">
            {filteredCodes.length} QR Codes
          </div>
        </div>

        <div className="qr-toolbar">
          {isSuperAdmin && (
            <select
              className="qr-filter-select"
              aria-label="Select restaurant"
              value={selectedRestaurantId}
              onChange={(event) =>
                setSelectedRestaurantId(event.target.value)
              }
              disabled={restaurants.length === 0}
            >
              <option value="">
                {restaurants.length
                  ? "Select Restaurant"
                  : "No restaurants available"}
              </option>
              {restaurantOptions.map((restaurant) => (
                <option
                  key={restaurant.id}
                  value={restaurant.id}
                >
                  {restaurant.label}
                </option>
              ))}
            </select>
          )}

          <div className="qr-search-box">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search table number..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            className="qr-filter-select"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="All">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <div className="qr-table-wrapper">
          <table className="qr-data-table">
            <thead>
              <tr>
                <th>TABLE</th>
                <th>QR CODE</th>
                <th>CAPACITY</th>
                <th>SCAN TRACKING</th>
                <th>CREATED DATE</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7">Loading QR codes...</td>
                </tr>
              ) : filteredCodes.map((qr) => (
                <tr key={qr.id}>
                  <td>
                    <div className="qr-table-name">
                      <div className="qr-mini-icon">
                        <QrCode size={19} />
                      </div>
                      <strong>{qr.tableNumber}</strong>
                    </div>
                  </td>

                  <td>
                    <span className="qr-generated-label">
                      <CheckCircle2 size={14} />
                      Generated
                    </span>
                  </td>

                  <td>{qr.capacity} Seats</td>

                  <td className="qr-scan-count">Not tracked</td>

                  <td>
                    {new Date(qr.createdAt).toLocaleDateString()}
                  </td>

                  <td>
                    <span
                      className={`qr-status ${
                        qr.status === "Active"
                          ? "active"
                          : "inactive"
                      }`}
                    >
                      {qr.status}
                    </span>
                  </td>

                  <td>
                    <div className="qr-row-actions">
                      <button
                        title="Preview QR"
                        onClick={() => setSelectedQR(qr)}
                      >
                        <Eye size={17} />
                      </button>

                      <button
                        title="Regenerate QR"
                        onClick={() => handleRegenerate(qr)}
                      >
                        <RefreshCw size={16} />
                      </button>

                      <button
                        title={
                          qr.status === "Active"
                            ? "Deactivate"
                            : "Activate"
                        }
                        onClick={() => handleToggleStatus(qr)}
                      >
                        <Power size={16} />
                      </button>

                      <button
                        title="Delete QR"
                        className="qr-delete-action"
                        onClick={() => handleDelete(qr)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {!loading && filteredCodes.length === 0 && (
                <tr>
                  <td colSpan="7">
                    <div className="qr-empty-state">
                      <QrCode size={38} />
                      <h3>No QR codes found</h3>
                      <p>
                        Generate a QR code for a table to get started.
                      </p>
                      <button
                        className="qr-primary-btn"
                        onClick={() => setShowGenerate(true)}
                      >
                        <Plus size={16} />
                        Generate QR
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <aside className="qr-performance-card">
        <div className="qr-performance-heading">
          <span aria-hidden="true">
            <BarChart3 size={19} />
          </span>
          <h2>QR Performance</h2>
        </div>
        <p className="qr-performance-description">
          Current code and table coverage.
        </p>

        <div className="qr-performance-list">
          <div className="qr-performance-item">
            <div className="qr-performance-item-heading">
              <span>Active QR codes</span>
              <strong>{qrReadiness.activeRate}%</strong>
            </div>
            <div className="qr-performance-track">
              <span
                className="is-green"
                style={{ width: `${qrReadiness.activeRate}%` }}
              />
            </div>
            <small>{stats.active} of {stats.total} codes active</small>
          </div>

          <div className="qr-performance-item">
            <div className="qr-performance-item-heading">
              <span>Available tables covered</span>
              <strong>{qrReadiness.tableCoverage}%</strong>
            </div>
            <div className="qr-performance-track">
              <span
                className="is-blue"
                style={{ width: `${qrReadiness.tableCoverage}%` }}
              />
            </div>
            <small>
              {qrReadiness.coveredTables} of {qrReadiness.eligibleTables} tables
            </small>
          </div>

          <div className="qr-performance-item">
            <div className="qr-performance-item-heading">
              <span>Inactive QR codes</span>
              <strong>{stats.inactive}</strong>
            </div>
            <div className="qr-performance-track">
              <span
                className="is-purple"
                style={{
                  width: `${stats.total
                    ? Math.round((stats.inactive / stats.total) * 100)
                    : 0}%`,
                }}
              />
            </div>
            <small>Can be reactivated at any time</small>
          </div>
        </div>

        <p className="qr-analytics-note">
          Scan counts and visit timing are not tracked yet.
        </p>
      </aside>
      </div>

      {/* Generate Modal */}
      {showGenerate && (
        <QRCodeModal
          tables={tables}
          existingCodes={qrCodes}
          onClose={() => setShowGenerate(false)}
          onGenerate={handleGenerate}
        />
      )}

      {/* QR Preview Modal */}
      {selectedQR && (
        <QRCodePreview
          qr={selectedQR}
          onClose={() => setSelectedQR(null)}
        />
      )}
    </div>
  );
}
