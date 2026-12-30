
import { useCallback, useEffect, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";

import {
  Armchair,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Users,
  CheckCircle2,
  Wrench,
  Eye,
  Pencil,
  Trash2,
  QrCode,
  Filter,
} from "lucide-react";

import {
  getTables,
  createTable,
  updateTable,
  deleteTable,
} from "../../../services/tableService";
import {
  createQrCode,
  getCustomerMenuUrl,
  getQrCodes,
} from "../../../services/qrCodeService";
import { getRestaurants } from "../../../services/restaurantService";
import { useAuth } from "../../../context/AuthContext";

import TableForm from "../../superadmin/tables/TableForm";
import TableDetails from "../../superadmin/tables/TableDetails";
import QRCodeModal from "../../superadmin/tables/QRCodeModal";

import "../../../styles/TableManagement.css";

const TABLES_PER_PAGE = 5;

export default function Tables() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "super_admin";
  const [tables, setTables] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState("");
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [qrCodes, setQrCodes] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);

  const [showForm, setShowForm] = useState(false);
  const [editingTable, setEditingTable] = useState(null);
  const [selectedTable, setSelectedTable] = useState(null);
  const [qrTable, setQrTable] = useState(null);

  const loadTables = useCallback(async () => {
    if (isSuperAdmin && !selectedRestaurantId) {
      setTables([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setPageError("");

    try {
      const data = await getTables(
        isSuperAdmin ? selectedRestaurantId : ""
      );
      setTables(data);
    } catch (error) {
      console.error("Table loading error:", error);
      setTables([]);
      setPageError(error.message || "Unable to load tables.");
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
    if (isSuperAdmin && !selectedRestaurantId) {
      return undefined;
    }

    let isMounted = true;
    getQrCodes(isSuperAdmin ? selectedRestaurantId : "")
      .then((data) => {
        if (isMounted) setQrCodes(data);
      })
      .catch((error) => {
        console.error("Table QR code loading error:", error);
        if (isMounted) {
          setPageError(error.message || "Unable to load table QR codes.");
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isSuperAdmin, selectedRestaurantId]);

  useEffect(() => {
    loadTables();
  }, [loadTables]);

  const stats = useMemo(
    () => [
      {
        title: "Total Tables",
        value: tables.length,
        icon: Armchair,
        color: "purple",
      },
      {
        title: "Available",
        value: tables.filter((t) => t.status === "Available").length,
        icon: CheckCircle2,
        color: "green",
      },
      {
        title: "Occupied",
        value: tables.filter((t) => t.status === "Occupied").length,
        icon: Users,
        color: "blue",
      },
      {
        title: "Maintenance",
        value: tables.filter((t) => t.status === "Maintenance").length,
        icon: Wrench,
        color: "red",
      },
    ],
    [tables]
  );

  const filteredTables = useMemo(() => {
    return tables.filter((table) => {
      const searchValue = search.toLowerCase();

      const matchesSearch =
        String(table.tableNumber || "").toLowerCase().includes(searchValue) ||
        String(table.tableName || "").toLowerCase().includes(searchValue);

      const matchesStatus =
        statusFilter === "All" || table.status === statusFilter;

      const matchesType =
        typeFilter === "All" || table.type === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [tables, search, statusFilter, typeFilter]);

  const pageCount = Math.max(
    1,
    Math.ceil(filteredTables.length / TABLES_PER_PAGE)
  );
  const visiblePage = Math.min(currentPage, pageCount);
  const visibleTables = useMemo(
    () =>
      filteredTables.slice(
        (visiblePage - 1) * TABLES_PER_PAGE,
        visiblePage * TABLES_PER_PAGE
      ),
    [filteredTables, visiblePage]
  );
  const firstVisibleTable = filteredTables.length
    ? (visiblePage - 1) * TABLES_PER_PAGE + 1
    : 0;
  const lastVisibleTable = Math.min(
    visiblePage * TABLES_PER_PAGE,
    filteredTables.length
  );
  const qrCodesByTableId = useMemo(
    () => new Map(qrCodes.map((qr) => [qr.tableId, qr])),
    [qrCodes]
  );

  const handleCreate = async (formData) => {
    const duplicate = tables.some(
      (table) =>
        String(table.tableNumber).toLowerCase() ===
          String(formData.tableNumber).toLowerCase() &&
        table.id !== editingTable?.id
    );

    if (duplicate) {
      setPageError("This table number already exists.");
      return;
    }

    setPageError("");
    try {
      if (editingTable) {
        await updateTable(
          editingTable.id,
          formData,
          isSuperAdmin ? selectedRestaurantId : ""
        );
      } else {
        await createTable(
          formData,
          isSuperAdmin ? selectedRestaurantId : ""
        );
      }

      await loadTables();
      setShowForm(false);
      setEditingTable(null);
    } catch (error) {
      setPageError(error.message || "Unable to save table.");
    }
  };

  const openAddForm = () => {
    setEditingTable(null);
    setShowForm(true);
  };

  const openEditForm = (table) => {
    setSelectedTable(null);
    setEditingTable(table);
    setShowForm(true);
  };

  const handleDelete = async (table) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${table.tableNumber}?`
    );

    if (!confirmed) return;

    setPageError("");
    try {
      await deleteTable(
        table.id,
        isSuperAdmin ? selectedRestaurantId : ""
      );
      await loadTables();
    } catch (error) {
      setPageError(error.message || "Unable to delete table.");
    }
  };

  const handleOpenQR = async (table) => {
    setPageError("");
    try {
      const restaurantId = isSuperAdmin ? selectedRestaurantId : "";
      let qr = qrCodesByTableId.get(table.id);

      if (!qr) {
        const codes = await getQrCodes(restaurantId);
        setQrCodes(codes);
        qr = codes.find((code) => code.tableId === table.id);
      }

      if (!qr) {
        qr = await createQrCode(table, restaurantId);
        setQrCodes((currentCodes) => [
          ...currentCodes.filter((code) => code.tableId !== table.id),
          qr,
        ]);
      }

      setQrTable({
        ...table,
        menuUrl: qr.menuUrl,
        qrToken: qr.qrToken,
      });
    } catch (error) {
      setPageError(error.message || "Unable to load this table QR code.");
    }
  };

  return (
    <div className="tm-page">
      {/* PAGE HEADER */}
      <div className="tm-page-header">
        <div>
          <span className="tm-eyebrow">DAILY OPERATIONS</span>
          <h1>Table Management</h1>
          <p>Manage tables, seating capacity, availability and QR codes.</p>
        </div>

        <button
          type="button"
          className="tm-btn tm-btn-primary"
          onClick={openAddForm}
          disabled={isSuperAdmin && !selectedRestaurantId}
        >
          <Plus size={18} />
          Add New Table
        </button>
      </div>

      {pageError && (
        <p role="alert" style={{ color: "#b42318" }}>
          {pageError}
        </p>
      )}

      {/* SUMMARY CARDS */}
      <div className="tm-stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="tm-stat-card" key={stat.title}>
              <div className={`tm-stat-icon ${stat.color}`}>
                <Icon size={22} />
              </div>

              <div>
                <p>{stat.title}</p>
                <h2>{stat.value}</h2>
              </div>
            </div>
          );
        })}
      </div>

      {/* TABLE LIST */}
      <div className="tm-panel">
        <div className="tm-panel-header">
          <div>
            <h2>All Tables</h2>
            <p>View and manage table availability and seating.</p>
          </div>

          <span className="tm-total-label">
            {filteredTables.length} Tables
          </span>
        </div>

        {/* SEARCH AND FILTERS */}
        <div className={`tm-toolbar${isSuperAdmin ? " has-restaurant" : ""}`}>
          {isSuperAdmin && (
            <select
              className="tm-restaurant-select"
              aria-label="Select restaurant"
              value={selectedRestaurantId}
              onChange={(event) => {
                setCurrentPage(1);
                setQrCodes([]);
                setSelectedRestaurantId(event.target.value);
              }}
              disabled={restaurants.length === 0}
            >
              <option value="">
                {restaurants.length
                  ? "Select Restaurant"
                  : "No restaurants available"}
              </option>
              {restaurants.map((restaurant) => (
                <option
                  key={restaurant._id || restaurant.id}
                  value={restaurant._id || restaurant.id}
                >
                  {restaurant.restaurantName || restaurant.name}
                </option>
              ))}
            </select>
          )}

          <div className="tm-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search table number or name..."
              value={search}
              onChange={(e) => {
                setCurrentPage(1);
                setSearch(e.target.value);
              }}
            />
          </div>

          <div className="tm-filter">
            <Filter size={17} />

            <select
              value={statusFilter}
              onChange={(e) => {
                setCurrentPage(1);
                setStatusFilter(e.target.value);
              }}
            >
              <option value="All">All Status</option>
              <option value="Available">Available</option>
              <option value="Occupied">Occupied</option>
              <option value="Inactive">Inactive</option>
              <option value="Maintenance">Maintenance</option>
            </select>
          </div>

          <div className="tm-filter">
            <select
              value={typeFilter}
              onChange={(e) => {
                setCurrentPage(1);
                setTypeFilter(e.target.value);
              }}
            >
              <option value="All">All Types</option>
              <option value="Indoor">Indoor</option>
              <option value="Outdoor">Outdoor</option>
              <option value="VIP">VIP</option>
              <option value="Family">Family</option>
            </select>
          </div>
        </div>

        {/* TABLE DATA */}
        <div className="tm-table-wrapper">
          <table className="tm-table">
            <thead>
              <tr>
                <th>TABLE</th>
                <th>CAPACITY</th>
                <th>SECTION</th>
                <th>STATUS</th>
                <th>QR CODE</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6">Loading tables...</td>
                </tr>
              ) : filteredTables.length > 0 ? (
                visibleTables.map((table) => {
                  const qrCode = qrCodesByTableId.get(table.id);

                  return (
                    <tr key={table.id}>
                      <td>
                        <div className="tm-table-name">
                          <strong className="tm-table-number-badge">
                            {table.tableNumber}
                          </strong>
                          {table.tableName &&
                            table.tableName !== table.tableNumber && (
                              <span className="tm-table-caption">
                                {table.tableName}
                              </span>
                            )}
                        </div>
                      </td>

                      <td>
                        <span className="tm-capacity">
                          {table.capacity} Seats
                        </span>
                      </td>

                      <td>{table.section || table.type || "—"}</td>

                      <td>
                        <span
                          className={`tm-status ${String(
                            table.status || ""
                          ).toLowerCase()}`}
                        >
                          {table.status}
                        </span>
                      </td>

                      <td>
                        {qrCode?.qrImage ? (
                          <button
                            type="button"
                            className="tm-qr-preview"
                            onClick={() => handleOpenQR(table)}
                            aria-label={`View QR code for table ${table.tableNumber}`}
                            title="View QR code"
                          >
                            <QRCodeSVG
                              value={getCustomerMenuUrl(qrCode)}
                              size={42}
                              level="H"
                              includeMargin
                            />
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="tm-qr-button"
                            onClick={() => handleOpenQR(table)}
                            disabled={["Inactive", "Maintenance"].includes(table.status)}
                          >
                            <QrCode size={17} />
                            Generate
                          </button>
                        )}
                      </td>

                      <td>
                        <div className="tm-actions">
                          <button
                            type="button"
                            title="View details"
                            aria-label={`View table ${table.tableNumber}`}
                            onClick={() => setSelectedTable(table)}
                          >
                            <Eye size={17} />
                          </button>

                          <button
                            type="button"
                            title="Edit table"
                            aria-label={`Edit table ${table.tableNumber}`}
                            onClick={() => openEditForm(table)}
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            type="button"
                            title="Delete table"
                            aria-label={`Delete table ${table.tableNumber}`}
                            className="tm-delete-action"
                            onClick={() => handleDelete(table)}
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="6">
                    <div className="tm-empty">
                      <Armchair size={35} />
                      <h3>No tables found</h3>
                      <p>Try changing your search or filters.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="tm-table-footer">
          <p>
            Showing {firstVisibleTable} to {lastVisibleTable} of{" "}
            {filteredTables.length} tables
          </p>

          {filteredTables.length > 0 && (
            <nav className="tm-pagination" aria-label="Table pages">
              <button
                type="button"
                className="tm-page-button"
                aria-label="Previous page"
                onClick={() => setCurrentPage(visiblePage - 1)}
                disabled={visiblePage === 1}
              >
                <ChevronLeft size={16} />
              </button>

              {Array.from({ length: pageCount }, (_, index) => index + 1).map(
                (page) => (
                  <button
                    type="button"
                    key={page}
                    className={`tm-page-button${page === visiblePage ? " is-active" : ""}`}
                    aria-label={`Page ${page}`}
                    aria-current={page === visiblePage ? "page" : undefined}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </button>
                )
              )}

              <button
                type="button"
                className="tm-page-button"
                aria-label="Next page"
                onClick={() => setCurrentPage(visiblePage + 1)}
                disabled={visiblePage === pageCount}
              >
                <ChevronRight size={16} />
              </button>
            </nav>
          )}
        </div>
      </div>

      {/* ADD / EDIT TABLE */}
      <TableForm
        isOpen={showForm}
        onClose={() => {
          setShowForm(false);
          setEditingTable(null);
        }}
        onSubmit={handleCreate}
        editingTable={editingTable}
      />

      {/* TABLE DETAILS */}
      <TableDetails
        table={selectedTable}
        onClose={() => setSelectedTable(null)}
        onEdit={openEditForm}
      />

      {/* QR CODE */}
      <QRCodeModal
        table={qrTable}
        onClose={() => setQrTable(null)}
      />
    </div>
  );
}
