import { useMemo, useState } from "react";
import { FiDownload, FiLink, FiSearch, FiCalendar, FiClock, FiUser, FiPlus, FiTrash, FiCheckCircle } from "react-icons/fi";
import { MdOutlineQrCode2, MdTableBar, MdBookOnline } from "react-icons/md";
import toast from "react-hot-toast";
import { useHotelState } from "../../hooks/useHotelState";
import { addReservation, deleteReservation } from "../../lib/state";

const statuses = ["All", "Available", "Occupied", "Reserved", "Cleaning"];

function QrPreview({ tableId }) {
  // Generate consistent pseudo-random pattern for QR visual representation
  const blocks = Array.from({ length: 49 }, (_, index) => (index * tableId + index + tableId) % 3 !== 0);

  return (
    <div className="qr-preview" aria-label={`QR preview for table ${tableId}`} style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "2px", width: "70px", height: "70px", background: "white", padding: "4px", borderRadius: "4px" }}>
      {blocks.map((isFilled, index) => (
        <span
          className={isFilled ? "filled" : ""}
          key={index}
          style={{ background: isFilled ? "black" : "transparent" }}
        />
      ))}
    </div>
  );
}

function Tables() {
  const { tables, reservations, updateTables } = useHotelState();
  const [activeTab, setActiveTab] = useState("Tables"); // Tables, Reservations
  const [activeStatus, setActiveStatus] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");

  // Reservation form fields
  const [newRes, setNewRes] = useState({
    customerName: "",
    phone: "",
    guests: 2,
    tableId: "1",
    date: "",
    time: "",
    notes: "",
  });

  const orderBaseUrl = typeof window !== "undefined" ? window.location.origin + "/order" : "http://localhost:3000/order";

  const filteredTables = useMemo(() => {
    return tables.filter((table) => {
      const matchesStatus = activeStatus === "All" || table.status === activeStatus;
      const matchesSearch = `${table.name} ${table.zone} ${table.activeOrder}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
      return matchesStatus && matchesSearch;
    });
  }, [tables, activeStatus, searchTerm]);

  const counts = useMemo(() => {
    const summary = {};
    statuses.forEach((status) => {
      summary[status] = status === "All" ? tables.length : tables.filter((table) => table.status === status).length;
    });
    return summary;
  }, [tables]);

  const changeStatus = (tableId, status) => {
    const updated = tables.map((table) => (table.id === tableId ? { ...table, status } : table));
    updateTables(updated);
    toast.success(`Table ${tableId} set to ${status}`);
  };

  const copyQrLink = async (tableId) => {
    const link = `${orderBaseUrl}?table=${tableId}`;
    try {
      await navigator.clipboard.writeText(link);
      toast.success(`Copied QR Link for Table ${tableId}`);
    } catch {
      toast.success(link);
    }
  };

  const handleCreateReservation = (e) => {
    e.preventDefault();
    if (!newRes.customerName.trim() || !newRes.date || !newRes.time) {
      toast.error("Please fill in customer name, date, and time");
      return;
    }

    const matchedTable = tables.find((t) => t.id.toString() === newRes.tableId.toString());
    const tableName = matchedTable ? matchedTable.name : `Table ${newRes.tableId}`;

    addReservation({
      customerName: newRes.customerName,
      phone: newRes.phone,
      guests: Number(newRes.guests),
      tableId: Number(newRes.tableId),
      tableName: tableName,
      date: newRes.date,
      time: newRes.time,
      notes: newRes.notes,
    });

    setNewRes({
      customerName: "",
      phone: "",
      guests: 2,
      tableId: "1",
      date: "",
      time: "",
      notes: "",
    });
  };

  const handleCancelReservation = (resId) => {
    deleteReservation(resId);
    toast.success("Reservation deleted successfully");
  };

  return (
    <main className="dashboard-content management-page">
      <section className="page-heading">
        <div>
          <p className="eyebrow">Seating & Booking Console</p>
          <h1>Manage table states and guest bookings</h1>
        </div>
        
        {/* Top selector */}
        <div className="category-tabs" style={{ background: "var(--surface)", padding: "4px", borderRadius: "8px" }}>
          <button
            className={activeTab === "Tables" ? "category-tab active" : "category-tab"}
            type="button"
            onClick={() => setActiveTab("Tables")}
          >
            <MdTableBar /> Tables Layout ({tables.length})
          </button>
          <button
            className={activeTab === "Reservations" ? "category-tab active" : "category-tab"}
            type="button"
            onClick={() => setActiveTab("Reservations")}
          >
            <MdBookOnline /> Reservations Book ({reservations.length})
          </button>
        </div>
      </section>

      {/* Summary figures */}
      <section className="summary-grid compact-summary">
        <article className="metric-card">
          <div className="metric-icon" style={{ background: "rgba(34, 197, 94, 0.12)", color: "#22c55e" }}><MdTableBar /></div>
          <div><span>Available Tables</span><strong>{counts.Available}</strong><small>Ready for check-in</small></div>
        </article>
        <article className="metric-card">
          <div className="metric-icon" style={{ background: "rgba(239, 68, 68, 0.12)", color: "#ef4444" }}><MdTableBar /></div>
          <div><span>Occupied Tables</span><strong>{counts.Occupied}</strong><small>Dining guests</small></div>
        </article>
        <article className="metric-card">
          <div className="metric-icon" style={{ background: "rgba(168, 85, 247, 0.12)", color: "#a855f7" }}><FiCalendar /></div>
          <div><span>Active Reservations</span><strong>{reservations.length}</strong><small>Confirmed slots</small></div>
        </article>
        <article className="metric-card">
          <div className="metric-icon" style={{ background: "rgba(14, 165, 233, 0.12)", color: "#0ea5e9" }}><MdOutlineQrCode2 /></div>
          <div><span>Total QR codes</span><strong>{tables.length}</strong><small>One per table</small></div>
        </article>
      </section>

      {activeTab === "Tables" ? (
        <section className="panel">
          <div className="management-toolbar">
            <div className="customer-search">
              <FiSearch />
              <input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search table, zone, order ID..." />
            </div>
            <div className="category-tabs">
              {statuses.map((status) => (
                <button className={status === activeStatus ? "category-tab active" : "category-tab"} type="button" key={status} onClick={() => setActiveStatus(status)}>
                  {status} ({counts[status]})
                </button>
              ))}
            </div>
          </div>

          <div className="table-management-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "20px", padding: "16px" }}>
            {filteredTables.map((table) => (
              <article className="table-management-card" key={table.id} style={{ display: "flex", gap: "16px", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "8px", padding: "16px" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px", alignItems: "center" }}>
                  <QrPreview tableId={table.id} />
                  <span style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase" }}>Table QR</span>
                </div>
                <div className="table-card-content" style={{ flex: 1, display: "flex", flexDirection: "column", gap: "6px" }}>
                  <div className="order-title-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <h2 style={{ fontSize: "18px", fontWeight: 700, margin: 0 }}>{table.name}</h2>
                      <span style={{ fontSize: "12px", color: "var(--muted)" }}>{table.zone} • {table.seats} seats</span>
                    </div>
                    <em className={`status-pill ${table.status.toLowerCase()}`}>{table.status}</em>
                  </div>
                  <p style={{ fontSize: "13px", color: "var(--text)" }}>Active State: <strong style={{ color: "var(--primary)" }}>{table.activeOrder}</strong></p>
                  <code style={{ fontSize: "11px", background: "var(--surface-soft)", padding: "4px 8px", borderRadius: "4px", wordBreak: "break-all" }}>{`/order?table=${table.id}`}</code>
                  <div className="admin-actions" style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                    <button type="button" onClick={() => copyQrLink(table.id)} style={{ padding: "4px 8px", fontSize: "12px" }}><FiLink /> Copy Link</button>
                    <button type="button" onClick={() => toast.success("QR physical sticker generated!")} style={{ padding: "4px 8px", fontSize: "12px" }}><FiDownload /> Download Sticker</button>
                  </div>
                  <div className="status-controls" style={{ display: "flex", flexWrap: "wrap", gap: "4px", marginTop: "10px", borderTop: "1px solid var(--border)", paddingTop: "10px" }}>
                    {statuses.filter((status) => status !== "All").map((status) => (
                      <button
                        className={status === table.status ? "active" : ""}
                        type="button"
                        key={status}
                        onClick={() => changeStatus(table.id, status)}
                        style={{ padding: "4px 8px", fontSize: "11px", background: status === table.status ? "var(--primary)" : "var(--surface-soft)", color: status === table.status ? "white" : "var(--text)", border: "1px solid var(--border)", borderRadius: "4px" }}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <section className="management-grid">
          <div className="panel panel-large">
            <div className="panel-header">
              <div>
                <h2>Reservation Logs</h2>
                <span>Confirmed customer bookings list</span>
              </div>
            </div>

            <div className="order-management-list" style={{ padding: "16px", minHeight: "300px" }}>
              {reservations.length === 0 ? (
                <div className="empty-cart">
                  <FiCalendar size={48} />
                  <strong>No bookings registered today</strong>
                  <span>Fill in the details to the right to book.</span>
                </div>
              ) : (
                reservations.map((res) => (
                  <article className="order-management-card" key={res.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", border: "1px solid var(--border)", padding: "16px", borderRadius: "8px", background: "var(--surface)" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                        <strong style={{ fontSize: "16px" }}>{res.customerName}</strong>
                        <span style={{ fontSize: "12px", background: "var(--surface-soft)", padding: "2px 6px", borderRadius: "4px" }}>{res.tableName}</span>
                        <em className="status-pill success">{res.status}</em>
                      </div>
                      <p style={{ fontSize: "13px", color: "var(--text)", margin: "4px 0" }}>
                        🗓 <strong>{res.date}</strong> at ⏰ <strong>{res.time}</strong> • 👥 {res.guests} Guests
                      </p>
                      {res.notes && <p style={{ fontSize: "12px", fontStyle: "italic", color: "var(--muted)" }}>"{res.notes}"</p>}
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "6px", alignItems: "flex-end" }}>
                      <span style={{ fontSize: "12px", color: "var(--muted)" }}>{res.phone || "No phone"}</span>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <button
                          type="button"
                          onClick={() => {
                            // Checkin reservation -> occupy table
                            const table = tables.find((t) => t.id === res.tableId);
                            if (table) {
                              changeStatus(res.tableId, "Occupied");
                              toast.success(`Checked-in ${res.customerName} at ${table.name}`);
                            }
                          }}
                          style={{ padding: "6px 12px", fontSize: "12px", background: "var(--primary)", color: "white", borderRadius: "4px", display: "flex", alignItems: "center", gap: "4px" }}
                        >
                          <FiCheckCircle /> Check In
                        </button>
                        <button
                          type="button"
                          className="danger-action"
                          onClick={() => handleCancelReservation(res.id)}
                          style={{ padding: "6px 12px", fontSize: "12px", background: "rgba(239, 68, 68, 0.08)", color: "#ef4444", border: "1px solid #ef4444", borderRadius: "4px" }}
                        >
                          <FiTrash /> Cancel
                        </button>
                      </div>
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>

          <aside className="panel form-panel">
            <div className="panel-header">
              <div>
                <h2>Book Table</h2>
                <span>Create a dining reservation</span>
              </div>
            </div>

            <form className="order-form" onSubmit={handleCreateReservation}>
              <label className="field">
                <span>Customer Name</span>
                <div className="input-shell">
                  <FiUser />
                  <input
                    value={newRes.customerName}
                    onChange={(e) => setNewRes({ ...newRes, customerName: e.target.value })}
                    placeholder="E.g. Amina Kamau"
                    required
                  />
                </div>
              </label>

              <label className="field">
                <span>Customer Phone</span>
                <div className="input-shell">
                  <FiUser />
                  <input
                    value={newRes.phone}
                    onChange={(e) => setNewRes({ ...newRes, phone: e.target.value })}
                    placeholder="E.g. +254 700 123 456"
                  />
                </div>
              </label>

              <div className="form-grid">
                <label className="field">
                  <span>Guest Count</span>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={newRes.guests}
                    onChange={(e) => setNewRes({ ...newRes, guests: Number(e.target.value) || 2 })}
                    required
                  />
                </label>

                <label className="field">
                  <span>Assign Table</span>
                  <select
                    value={newRes.tableId}
                    onChange={(e) => setNewRes({ ...newRes, tableId: e.target.value })}
                  >
                    {tables.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.seats} seats - {t.zone})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="form-grid">
                <label className="field">
                  <span>Date</span>
                  <div className="input-shell">
                    <FiCalendar />
                    <input
                      type="date"
                      value={newRes.date}
                      onChange={(e) => setNewRes({ ...newRes, date: e.target.value })}
                      required
                    />
                  </div>
                </label>

                <label className="field">
                  <span>Time Slot</span>
                  <div className="input-shell">
                    <FiClock />
                    <input
                      type="time"
                      value={newRes.time}
                      onChange={(e) => setNewRes({ ...newRes, time: e.target.value })}
                      required
                    />
                  </div>
                </label>
              </div>

              <label className="field">
                <span>Special Details</span>
                <textarea
                  value={newRes.notes}
                  onChange={(e) => setNewRes({ ...newRes, notes: e.target.value })}
                  placeholder="E.g. Window preferred, vegan preferences, birthday cake..."
                />
              </label>

              <button className="primary-button" type="submit">
                <FiPlus /> Confirm Booking
              </button>
            </form>
          </aside>
        </section>
      )}
    </main>
  );
}

export default Tables;
