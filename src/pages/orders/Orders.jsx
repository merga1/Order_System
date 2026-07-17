import { useMemo, useState, useEffect, useRef } from "react";
import { 
  CheckCircle, 
  Clock, 
  Search, 
  XCircle, 
  Play, 
  Check, 
  Printer, 
  Eye, 
  Trash2, 
  AlertTriangle, 
  Bell, 
  DollarSign, 
  CreditCard,
  Utensils
} from "lucide-react";
import { MdKitchen, MdOutlineRestaurant } from "react-icons/md";
import toast from "react-hot-toast";
import { useHotelState } from "../../hooks/useHotelState";
import { updateOrderStatus, updatePaymentStatus } from "../../lib/state";

const filters = ["All", "Pending", "Preparing", "Ready", "Completed", "Cancelled"];

// Live Clock for KDS Queue Tickets
function QueueTimer({ timestamp }) {
  const [elapsed, setElapsed] = useState("");
  const [severity, setSeverity] = useState("green");

  useEffect(() => {
    const updateTimer = () => {
      if (!timestamp) {
        setElapsed("New");
        setSeverity("green");
        return;
      }
      const diffSec = Math.floor((Date.now() - timestamp) / 1000);
      if (diffSec < 60) {
        setElapsed("Just now");
        setSeverity("green");
      } else {
        const diffMin = Math.floor(diffSec / 60);
        setElapsed(`${diffMin}m ago`);
        if (diffMin < 3) {
          setSeverity("green");
        } else if (diffMin < 5) {
          setSeverity("yellow");
        } else {
          setSeverity("red");
        }
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 15000); // Update every 15s
    return () => clearInterval(interval);
  }, [timestamp]);

  const style = {
    fontWeight: "bold",
    fontSize: "12px",
    display: "inline-flex",
    alignItems: "center",
    gap: "4px",
    padding: "3px 8px",
    borderRadius: "12px",
  };

  if (severity === "red") {
    return (
      <span style={{ ...style, background: "rgba(239, 68, 68, 0.15)", color: "#ef4444" }}>
        <Clock size={12} className="animate-pulse" /> {elapsed} (Urgent)
      </span>
    );
  } else if (severity === "yellow") {
    return (
      <span style={{ ...style, background: "rgba(245, 158, 11, 0.15)", color: "#f59e0b" }}>
        <Clock size={12} /> {elapsed}
      </span>
    );
  } else {
    return (
      <span style={{ ...style, background: "rgba(34, 197, 94, 0.15)", color: "#22c55e" }}>
        <Clock size={12} /> {elapsed}
      </span>
    );
  }
}

function Orders() {
  const { orders, updateOrders } = useHotelState();
  const [viewMode, setViewMode] = useState("All"); // All, Waiter, Kitchen
  const [activeFilter, setActiveFilter] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  
  // Pure state-driven timestamp for render-level calculations
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  // Kitchen KDS alert configurations
  const [kdsBell, setKdsBell] = useState(true);
  const lastOrderCountRef = useRef(orders.length);

  // Cashier Payment Modal State
  const [showPaymentModal, setShowPaymentModal] = useState(null);
  const [modalPaymentStatus, setModalPaymentStatus] = useState("Pending");
  const [modalPaymentMethod, setModalPaymentMethod] = useState("Cash");

  // Play a beautiful, gentle browser alert sound (or visual notification) when a new order arrives
  useEffect(() => {
    if (viewMode === "Kitchen" && orders.length > lastOrderCountRef.current) {
      if (kdsBell) {
        toast("🔔 New Order Queued in Kitchen!", {
          icon: "🍳",
          style: {
            background: "var(--primary)",
            color: "white",
            fontWeight: "bold",
          }
        });
        
        // Soft synth beep as fallback audio indicator
        try {
          const context = new (window.AudioContext || window.webkitAudioContext)();
          const osc = context.createOscillator();
          const gain = context.createGain();
          osc.connect(gain);
          gain.connect(context.destination);
          osc.type = "sine";
          osc.frequency.setValueAtTime(587.33, context.currentTime); // D5 note
          gain.gain.setValueAtTime(0.08, context.currentTime);
          osc.start();
          osc.stop(context.currentTime + 0.15);
        } catch {
          // AudioContext blocked or unsupported
        }
      }
    }
    lastOrderCountRef.current = orders.length;
  }, [orders, viewMode, kdsBell]);

  // Safe Order Item Formatter
  const formatOrderItem = (item) => {
    if (typeof item === "string") return item;
    if (item && typeof item === "object") {
      const parts = [];
      parts.push(`${item.name} x${item.quantity}`);
      if (item.price) {
        parts.push(`($${(item.price * item.quantity).toFixed(2)})`);
      }
      return parts.join(" ");
    }
    return "Unknown Menu Item";
  };

  // Kitchen KDS Dynamic Priority Queue & Sorting Algorithm
  const sortedKdsOrders = useMemo(() => {
    const list = orders.filter((o) => o.status === "Pending" || o.status === "Preparing");
    
    const processed = list.map((order) => {
      let priority = "NORMAL";
      let priorityScore = 1;

      // 1. VIP Customer check (Amina K., James N., or specific names from seed)
      const isVIP = ["Amina K.", "James N."].includes(order.customer);
      
      // 2. Special Allergens / Urgent notes checking
      const notes = (order.notes || "").toLowerCase();
      const isUrgent = notes.includes("allergy") || notes.includes("allerg") || notes.includes("asap") || notes.includes("urgent") || notes.includes("no onion");

      // 3. Queue Duration checking (> 5 mins is critical priority)
      const elapsedMs = now - (order.timestamp || now);
      const isDelayed = elapsedMs > 300000;

      if (isVIP || isUrgent || isDelayed) {
        priority = "HIGH";
        priorityScore = 2;
      }

      return {
        ...order,
        priority,
        priorityScore,
        elapsedMs,
      };
    });

    // Sort KDS: HIGH priority first, then oldest elapsed time first
    return processed.sort((a, b) => {
      if (b.priorityScore !== a.priorityScore) {
        return b.priorityScore - a.priorityScore;
      }
      return (a.timestamp || 0) - (b.timestamp || 0);
    });
  }, [orders, now]);

  // Main order routing / filter list
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (viewMode === "Kitchen") {
        return false; // Rendered by sortedKdsOrders instead
      } else if (viewMode === "Waiter") {
        // Waiters only focus on Ready to serve and Delivery states
        if (order.status !== "Ready" && order.status !== "Completed" && order.status !== "Pending") return false;
      } else {
        // Administrative filter
        if (activeFilter !== "All" && order.status !== activeFilter) return false;
      }

      const orderItemStr = order.items.map(formatOrderItem).join(" ");
      const matchesSearch = `${order.id} ${order.table} ${order.customer} ${orderItemStr}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase());

      return matchesSearch;
    });
  }, [orders, viewMode, activeFilter, searchTerm]);

  // Counts for badge notifications
  const counts = useMemo(() => {
    const summary = {};
    filters.forEach((f) => {
      summary[f] = f === "All" ? orders.length : orders.filter((o) => o.status === f).length;
    });
    return summary;
  }, [orders]);

  const handleStatusChange = (orderId, newStatus) => {
    updateOrderStatus(orderId, newStatus);
    toast.success(`Order ${orderId} updated to ${newStatus}`);
  };

  const handlePrintReceipt = (order) => {
    setSelectedOrder(order);
    toast.success(`Receipt printed for ${order.id}`);
  };

  const handleDeleteOrder = (orderId) => {
    const updated = orders.filter((o) => o.id !== orderId);
    updateOrders(updated);
    toast.success("Order record cleared");
  };

  // Open cashier modal to update payment state
  const handleOpenPaymentModal = (order) => {
    setShowPaymentModal(order);
    setModalPaymentStatus(order.payment || "Pending");
    setModalPaymentMethod(order.paymentMethod || "Cash");
  };

  // Save details from Cashier payment modal
  const handleSavePaymentDetails = () => {
    if (!showPaymentModal) return;
    updatePaymentStatus(showPaymentModal.id, modalPaymentStatus, modalPaymentMethod);
    toast.success(`Payment details for ${showPaymentModal.id} updated to ${modalPaymentStatus} (${modalPaymentMethod})`);
    setShowPaymentModal(null);
  };

  return (
    <main className="dashboard-content management-page" id="orders-page-root">
      <section className="page-heading">
        <div>
          <p className="eyebrow">Service Operations</p>
          <h1>Hotel Dining & Table Orders</h1>
        </div>
        
        {/* Role Switch Tabs */}
        <div className="category-tabs" style={{ background: "var(--surface)", padding: "4px", borderRadius: "8px" }}>
          <button
            className={viewMode === "All" ? "category-tab active" : "category-tab"}
            type="button"
            onClick={() => setViewMode("All")}
          >
            All Orders ({orders.length})
          </button>
          <button
            className={viewMode === "Kitchen" ? "category-tab active" : "category-tab"}
            type="button"
            style={{ display: "flex", alignItems: "center", gap: "6px" }}
            onClick={() => {
              setViewMode("Kitchen");
              toast.success("KDS Monitor active - sorted by priority");
            }}
          >
            <MdKitchen /> Kitchen KDS ({sortedKdsOrders.length})
          </button>
          <button
            className={viewMode === "Waiter" ? "category-tab active" : "category-tab"}
            type="button"
            style={{ display: "flex", alignItems: "center", gap: "6px" }}
            onClick={() => {
              setViewMode("Waiter");
              toast.success("Switched to Waiter Delivery Board");
            }}
          >
            <MdOutlineRestaurant /> Waiter Board ({orders.filter(o => o.status === "Ready").length})
          </button>
        </div>
      </section>

      {/* Summary Figure Grid */}
      <section className="summary-grid compact-summary">
        <article className="metric-card">
          <div className="metric-icon" style={{ background: "rgba(245, 158, 11, 0.12)", color: "#f59e0b" }}><Clock size={18} /></div>
          <div><span>Pending Queue</span><strong>{counts.Pending}</strong><small>Awaiting kitchen</small></div>
        </article>
        <article className="metric-card">
          <div className="metric-icon" style={{ background: "rgba(14, 165, 233, 0.12)", color: "#0ea5e9" }}><MdKitchen size={18} /></div>
          <div><span>In Preparation</span><strong>{counts.Preparing}</strong><small>Kitchen cooking</small></div>
        </article>
        <article className="metric-card">
          <div className="metric-icon" style={{ background: "rgba(139, 92, 246, 0.12)", color: "#8b5cf6" }}><MdOutlineRestaurant size={18} /></div>
          <div><span>Ready for Pickup</span><strong>{counts.Ready}</strong><small>Food is hot!</small></div>
        </article>
        <article className="metric-card">
          <div className="metric-icon" style={{ background: "rgba(22, 163, 74, 0.12)", color: "#16a34a" }}><CheckCircle size={18} /></div>
          <div><span>Completed Today</span><strong>{counts.Completed}</strong><small>Bills closed</small></div>
        </article>
      </section>

      {/* RENDER KITCHEN DISPLAY SYSTEM (KDS) */}
      {viewMode === "Kitchen" ? (
        <section className="panel" style={{ background: "var(--sidebar)", border: "1px solid #374151", borderRadius: "12px", padding: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #374151", paddingBottom: "16px", marginBottom: "16px", flexWrap: "wrap", gap: "12px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <MdKitchen size={24} style={{ color: "var(--primary)" }} />
              <div>
                <h2 style={{ fontSize: "18px", color: "white", fontWeight: 700 }}>Kitchen Display System (KDS) Monitor</h2>
                <p style={{ fontSize: "12px", color: "#9ca3af" }}>Auto-sorting by priority score & time queue</p>
              </div>
            </div>
            
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <button 
                type="button" 
                onClick={() => setKdsBell(!kdsBell)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "6px 12px",
                  fontSize: "12px",
                  borderRadius: "6px",
                  background: kdsBell ? "rgba(37, 99, 235, 0.2)" : "rgba(156, 163, 175, 0.1)",
                  border: kdsBell ? "1px solid var(--primary)" : "1px solid #4b5563",
                  color: kdsBell ? "white" : "#9ca3af"
                }}
              >
                <Bell size={14} style={{ color: kdsBell ? "var(--primary)" : "#9ca3af" }} />
                <span>KDS Alarm: {kdsBell ? "Active" : "Muted"}</span>
              </button>
              <div style={{ fontSize: "12px", color: "white", background: "#1f2937", padding: "6px 12px", borderRadius: "6px", border: "1px solid #374151" }}>
                Active Tickets: <strong style={{ color: "var(--primary)" }}>{sortedKdsOrders.length}</strong>
              </div>
            </div>
          </div>

          {sortedKdsOrders.length === 0 ? (
            <div style={{ textAlign: "center", padding: "64px 20px", color: "#9ca3af", display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
              <CheckCircle size={48} style={{ color: "#22c55e" }} />
              <strong style={{ fontSize: "18px", color: "white" }}>All Clear! No Pending Tickets</strong>
              <p style={{ fontSize: "14px" }}>Kitchen staff can take a quick breather.</p>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "16px" }}>
              {sortedKdsOrders.map((order) => {
                const isHighPriority = order.priority === "HIGH";
                const isPreparing = order.status === "Preparing";

                return (
                  <article 
                    key={order.id} 
                    style={{
                      background: "#1f2937",
                      border: isHighPriority ? "2px solid #ef4444" : "1px solid #374151",
                      borderRadius: "10px",
                      display: "flex",
                      flexDirection: "column",
                      boxShadow: "0 4px 6px -1px rgba(0,0,0,0.3)",
                      overflow: "hidden"
                    }}
                  >
                    {/* Header Block of Ticket */}
                    <div style={{ 
                      padding: "12px", 
                      background: isHighPriority ? "rgba(239, 68, 68, 0.1)" : "rgba(55, 65, 81, 0.5)", 
                      borderBottom: "1px solid #374151",
                      display: "flex", 
                      justifyContent: "space-between", 
                      alignItems: "flex-start" 
                    }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <h3 style={{ fontSize: "16px", fontWeight: "bold", color: "white", margin: 0 }}>{order.id}</h3>
                          {isHighPriority && (
                            <span style={{ fontSize: "10px", background: "#ef4444", color: "white", padding: "2px 6px", borderRadius: "10px", fontWeight: 700 }}>
                              HIGH PRIORITY
                            </span>
                          )}
                        </div>
                        <span style={{ fontSize: "11px", color: "#9ca3af", display: "block", marginTop: "2px" }}>
                          Table: <strong style={{ color: "white" }}>{order.table}</strong> • {order.customer || "Guest"}
                        </span>
                      </div>
                      <QueueTimer timestamp={order.timestamp} />
                    </div>

                    {/* Content Section (Dish List) */}
                    <div style={{ padding: "12px", flex: 1, display: "flex", flexDirection: "column", gap: "10px" }}>
                      <div style={{ flex: 1 }}>
                        <span style={{ fontSize: "11px", textTransform: "uppercase", color: "var(--primary)", fontWeight: "bold", letterSpacing: "0.5px" }}>Ordered Items</span>
                        <ul style={{ listStyle: "none", padding: 0, margin: "4px 0 0 0", color: "#f3f4f6", fontSize: "13px" }}>
                          {order.items.map((it, idx) => (
                            <li key={idx} style={{ padding: "5px 0", borderBottom: "1px dashed #374151", display: "flex", justifyContent: "space-between" }}>
                              <span>{formatOrderItem(it)}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {order.notes && (
                        <div style={{ padding: "8px", background: "rgba(245, 158, 11, 0.1)", borderRadius: "6px", borderLeft: "3px solid #f59e0b" }}>
                          <span style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", color: "#f59e0b", fontWeight: "bold" }}>
                            <AlertTriangle size={12} /> Kitchen Notes
                          </span>
                          <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#e5e7eb", fontStyle: "italic" }}>
                            "{order.notes}"
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Actions Block */}
                    <div style={{ padding: "12px", background: "#111827", borderTop: "1px solid #374151" }}>
                      {!isPreparing ? (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(order.id, "Preparing")}
                          style={{
                            width: "100%",
                            padding: "8px",
                            background: "var(--primary)",
                            color: "white",
                            border: "none",
                            borderRadius: "6px",
                            fontWeight: "bold",
                            fontSize: "13px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "6px",
                            cursor: "pointer"
                          }}
                        >
                          <Play size={14} fill="white" /> Start Cooking
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(order.id, "Ready")}
                          style={{
                            width: "100%",
                            padding: "8px",
                            background: "#8b5cf6",
                            color: "white",
                            border: "none",
                            borderRadius: "6px",
                            fontWeight: "bold",
                            fontSize: "13px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "6px",
                            cursor: "pointer"
                          }}
                        >
                          <Check size={14} strokeWidth={3} /> Mark as Ready
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        /* RENDER REGULAR ORDERS (ADMIN / WAITER MODE) */
        <section className="panel">
          <div className="management-toolbar" style={{ borderBottom: "1px solid var(--border)" }}>
            <div className="customer-search">
              <Search size={16} />
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search order ID, table, or guest..."
              />
            </div>

            {viewMode === "All" && (
              <div className="category-tabs">
                {filters.map((filter) => (
                  <button
                    className={filter === activeFilter ? "category-tab active" : "category-tab"}
                    type="button"
                    key={filter}
                    onClick={() => setActiveFilter(filter)}
                  >
                    {filter} ({counts[filter]})
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="order-management-list" style={{ padding: "16px", minHeight: "300px" }}>
            {filteredOrders.length === 0 ? (
              <div className="empty-cart">
                <Utensils size={48} style={{ color: "var(--muted)" }} />
                <strong>No matches found</strong>
                <span>Try adjusting your search criteria.</span>
              </div>
            ) : (
              filteredOrders.map((order) => {
                const isPaid = order.payment === "Paid";
                const isRefunded = order.payment === "Refunded";

                return (
                  <article className="order-management-card" key={order.id}>
                    <div className="order-card-main">
                      <div className="order-title-row">
                        <div>
                          <h2>{order.id}</h2>
                          <span>
                            {order.table} • {order.customer || "Walk-in Guest"} • {order.time}
                          </span>
                        </div>
                        <em className={`status-pill ${order.status.toLowerCase()}`}>{order.status}</em>
                      </div>

                      <ul className="order-items-list" style={{ marginTop: "12px" }}>
                        {order.items.map((it, idx) => (
                          <li key={idx} style={{ padding: "4px 0", fontSize: "14px" }}>
                            {formatOrderItem(it)}
                          </li>
                        ))}
                      </ul>

                      {order.notes && (
                        <p style={{ marginTop: "12px", fontStyle: "italic", fontSize: "13px", color: "#f59e0b" }}>
                          Note: {order.notes}
                        </p>
                      )}
                    </div>

                    <div className="order-card-side" style={{ borderLeft: "1px solid var(--border)" }}>
                      <strong style={{ fontSize: "22px", color: "var(--text)" }}>
                        ${order.total.toFixed(2)}
                      </strong>

                      {/* Cashier Payment Status Indicator Badge */}
                      <div style={{ margin: "8px 0" }}>
                        <span 
                          onClick={() => handleOpenPaymentModal(order)}
                          className={`status-pill ${
                            isPaid ? "success" : isRefunded ? "cancelled" : "warning"
                          }`}
                          style={{ 
                            display: "inline-flex", 
                            alignItems: "center", 
                            gap: "4px", 
                            cursor: "pointer",
                            transition: "all 0.2s"
                          }}
                          title="Click to manually update payment status"
                        >
                          {isPaid ? <Check size={10} strokeWidth={3} /> : isRefunded ? <XCircle size={10} /> : <Clock size={10} />}
                          Payment: {order.payment || "Pending"}
                        </span>
                        <small style={{ display: "block", fontSize: "10px", color: "var(--muted)", textAlign: "center", marginTop: "2px" }}>
                          ({order.paymentMethod || "Unspecified"})
                        </small>
                      </div>

                      <span style={{ fontSize: "12px", color: "var(--muted)", display: "block" }}>
                        {order.phone || "No phone contact"}
                      </span>

                      <div className="admin-actions vertical-actions" style={{ marginTop: "12px" }}>
                        {/* Status Transition buttons */}
                        {viewMode === "Waiter" && order.status === "Ready" && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(order.id, "Completed")}
                            style={{ background: "var(--success)", color: "white" }}
                          >
                            <CheckCircle size={14} /> Deliver & Close
                          </button>
                        )}

                        {viewMode === "All" && (
                          <>
                            {order.status === "Pending" && (
                              <button type="button" onClick={() => handleStatusChange(order.id, "Preparing")}>
                                <Play size={12} fill="currentColor" /> Accept & Prepare
                              </button>
                            )}
                            {order.status === "Preparing" && (
                              <button type="button" onClick={() => handleStatusChange(order.id, "Ready")}>
                                <Check size={12} strokeWidth={3} /> Mark Kitchen Ready
                              </button>
                            )}
                            {order.status === "Ready" && (
                              <button type="button" onClick={() => handleStatusChange(order.id, "Completed")}>
                                <CheckCircle size={12} /> Complete Delivery
                              </button>
                            )}
                            
                            {/* Update Payment Quick Launcher */}
                            <button 
                              type="button" 
                              onClick={() => handleOpenPaymentModal(order)}
                              style={{ border: "1px solid var(--border)", background: "var(--surface-soft)", fontSize: "12px" }}
                            >
                              <DollarSign size={12} /> Cashier Terminal
                            </button>
                          </>
                        )}

                        {/* Shared Actions Row */}
                        <div style={{ display: "flex", gap: "6px", width: "100%" }}>
                          <button
                            type="button"
                            style={{ flex: 1, padding: "6px", fontSize: "12px", minHeight: "32px" }}
                            onClick={() => handlePrintReceipt(order)}
                          >
                            <Printer size={12} /> Receipt
                          </button>
                          <button
                            type="button"
                            style={{ flex: 1, padding: "6px", fontSize: "12px", minHeight: "32px" }}
                            onClick={() => setSelectedOrder(order)}
                          >
                            <Eye size={12} /> View
                          </button>
                        </div>

                        {/* Cancel / Delete Operations */}
                        {order.status !== "Completed" && order.status !== "Cancelled" && (
                          <button
                            className="danger-action"
                            type="button"
                            onClick={() => handleStatusChange(order.id, "Cancelled")}
                          >
                            <XCircle size={12} /> Cancel Order
                          </button>
                        )}

                        {order.status === "Cancelled" && (
                          <button
                            className="danger-action"
                            type="button"
                            onClick={() => handleDeleteOrder(order.id)}
                            style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "4px" }}
                          >
                            <Trash2 size={12} /> Clear Log
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>
      )}

      {/* CASHIER MANUAL PAYMENT UPDATE MODAL */}
      {showPaymentModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0, 0, 0, 0.4)", backdropFilter: "blur(4px)", display: "grid", placeItems: "center", zIndex: 1100, padding: "16px" }}>
          <div className="panel" style={{ width: "100%", maxWidth: "440px", padding: "24px", display: "flex", flexDirection: "column", gap: "16px", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "10px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border)", paddingBottom: "12px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <CreditCard size={18} style={{ color: "var(--primary)" }} />
                <h3 style={{ fontSize: "16px", fontWeight: 700, margin: 0, color: "var(--text)" }}>Cashier Counter Settlement</h3>
              </div>
              <button 
                onClick={() => setShowPaymentModal(null)} 
                style={{ background: "transparent", border: "none", fontSize: "20px", cursor: "pointer", color: "var(--muted)" }}
              >
                &times;
              </button>
            </div>
            
            <div style={{ background: "var(--surface-soft)", padding: "12px", borderRadius: "6px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "4px" }}>
                <span style={{ color: "var(--muted)" }}>Order Reference:</span>
                <strong style={{ color: "var(--text)" }}>{showPaymentModal.id}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "4px" }}>
                <span style={{ color: "var(--muted)" }}>Table Number:</span>
                <strong style={{ color: "var(--text)" }}>{showPaymentModal.table}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "4px" }}>
                <span style={{ color: "var(--muted)" }}>Guest Name:</span>
                <strong style={{ color: "var(--text)" }}>{showPaymentModal.customer || "Walk-in"}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "15px", borderTop: "1px dashed var(--border)", marginTop: "8px", paddingTop: "8px" }}>
                <span style={{ fontWeight: "bold" }}>Amount Due:</span>
                <strong style={{ color: "var(--primary)" }}>${showPaymentModal.total.toFixed(2)}</strong>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "var(--text)" }}>Update Payment Status</label>
              <select
                value={modalPaymentStatus}
                onChange={(e) => setModalPaymentStatus(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px",
                  borderRadius: "6px",
                  border: "1px solid var(--border)",
                  background: "var(--surface-soft)",
                  color: "var(--text)"
                }}
              >
                <option value="Pending">Pending (Awaiting payment)</option>
                <option value="Paid">Paid (Settled at counter)</option>
                <option value="Refunded">Refunded (Cancelled/Returned)</option>
              </select>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "var(--text)" }}>Payment Method</label>
              <select
                value={modalPaymentMethod}
                onChange={(e) => setModalPaymentMethod(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px",
                  borderRadius: "6px",
                  border: "1px solid var(--border)",
                  background: "var(--surface-soft)",
                  color: "var(--text)"
                }}
              >
                <option value="Cash">Cash at Counter</option>
                <option value="Card">Credit/Debit Card</option>
                <option value="Chapa">Chapa Pay</option>
                <option value="Mobile Money">Mobile Money (M-Pesa)</option>
              </select>
            </div>

            <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
              <button
                type="button"
                className="secondary-button"
                style={{ flex: 1, minHeight: "38px" }}
                onClick={() => setShowPaymentModal(null)}
              >
                Discard
              </button>
              <button
                type="button"
                className="primary-button"
                style={{ flex: 1, minHeight: "38px" }}
                onClick={handleSavePaymentDetails}
              >
                Save Updates
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRINT RECEIPT / DETAILED INSPECTION MODAL */}
      {selectedOrder && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0, 0, 0, 0.4)", backdropFilter: "blur(3px)", display: "grid", placeItems: "center", zIndex: 1000, padding: "16px" }}>
          <div style={{ background: "white", padding: "32px", borderRadius: "8px", width: "100%", maxWidth: "420px", color: "black", boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1)", border: "1px solid #ddd" }}>
            <div style={{ textAlign: "center", borderBottom: "2px dashed #000", paddingBottom: "16px" }}>
              <h2 style={{ fontSize: "20px", fontWeight: 800 }}>TableTap Grand Hotel</h2>
              <p style={{ fontSize: "13px" }}>Experiencing Premium QR Dining</p>
              <p style={{ fontSize: "11px", color: "#666" }}>123 Avenue Blvd, Nairobi, KE</p>
            </div>
            
            <div style={{ margin: "16px 0", fontSize: "13px", lineHeight: "1.6" }}>
              <p><strong>Order ID:</strong> {selectedOrder.id}</p>
              <p><strong>Date & Time:</strong> {selectedOrder.time} (Live Sync)</p>
              <p><strong>Table / Allocation:</strong> {selectedOrder.table}</p>
              <p><strong>Customer name:</strong> {selectedOrder.customer || "Walk-in"}</p>
              <p><strong>Settle Status:</strong> {selectedOrder.payment} ({selectedOrder.paymentMethod || "Cash"})</p>
            </div>

            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #000" }}>
                  <th style={{ textAlign: "left", padding: "6px 0" }}>Item Description</th>
                  <th style={{ textAlign: "right", padding: "6px 0" }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {selectedOrder.items.map((it, idx) => (
                  <tr key={idx} style={{ borderBottom: "1px solid #eee" }}>
                    <td style={{ padding: "8px 0" }}>{formatOrderItem(it)}</td>
                    <td style={{ textAlign: "right" }}>Included</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ borderTop: "2px dashed #000", marginTop: "16px", paddingTop: "12px", textAlign: "right" }}>
              <p style={{ fontSize: "16px", fontWeight: 800 }}>Amount Due: ${selectedOrder.total.toFixed(2)}</p>
              <small style={{ fontSize: "11px", color: "#666", display: "block" }}>Includes 16% VAT and 5% service fee</small>
            </div>

            <div style={{ textAlign: "center", marginTop: "24px", display: "flex", gap: "10px" }}>
              <button
                className="secondary-button"
                style={{ flex: 1, minHeight: "38px" }}
                onClick={() => setSelectedOrder(null)}
              >
                Close Receipt
              </button>
              <button
                className="primary-button"
                style={{ flex: 1, minHeight: "38px" }}
                onClick={() => {
                  window.print();
                }}
              >
                Print Ticket
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default Orders;
