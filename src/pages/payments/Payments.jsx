import { useMemo, useState } from "react";
import { FiCheckCircle, FiClock, FiSearch, FiDollarSign } from "react-icons/fi";
import { MdOutlinePayments } from "react-icons/md";
import toast from "react-hot-toast";
import { useHotelState } from "../../hooks/useHotelState";
import { updatePaymentStatus } from "../../lib/state";

const filters = ["All", "Paid", "Unpaid"];

function Payments() {
  const { orders } = useHotelState();
  const [activeFilter, setActiveFilter] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");

  const transactions = useMemo(() => {
    return orders.map((order) => ({
      id: `PAY-${order.id.split("-")[1] || order.id}`,
      orderId: order.id,
      table: order.table,
      customer: order.customer,
      amount: order.total,
      method: order.paymentMethod || "Cash",
      status: order.payment, // Paid, Unpaid
      time: order.time,
    }));
  }, [orders]);

  const filteredPayments = useMemo(() => {
    return transactions.filter((payment) => {
      const matchesStatus = activeFilter === "All" || payment.status === activeFilter;
      const matchesSearch = `${payment.id} ${payment.orderId} ${payment.table} ${payment.customer} ${payment.method}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
      return matchesStatus && matchesSearch;
    });
  }, [transactions, activeFilter, searchTerm]);

  const stats = useMemo(() => {
    const total = transactions
      .filter((p) => p.status === "Paid")
      .reduce((sum, p) => sum + p.amount, 0);
    const pending = transactions
      .filter((p) => p.status === "Unpaid")
      .reduce((sum, p) => sum + p.amount, 0);
    return { total, pending };
  }, [transactions]);

  const counts = useMemo(() => {
    const summary = {};
    filters.forEach((filter) => {
      summary[filter] = filter === "All" ? transactions.length : transactions.filter((p) => p.status === filter).length;
    });
    return summary;
  }, [transactions]);

  const handleApprove = (orderId, paymentId) => {
    updatePaymentStatus(orderId, "Paid");
    toast.success(`Payment settled for ${paymentId}`);
  };

  return (
    <main className="dashboard-content management-page">
      <section className="page-heading">
        <div>
          <p className="eyebrow">Financials</p>
          <h1>Payment Transactions & Settlement</h1>
        </div>
        <button className="secondary-button" type="button" onClick={() => {
          window.print();
        }}>
          Export Payouts
        </button>
      </section>

      <section className="summary-grid compact-summary">
        <article className="metric-card">
          <div className="metric-icon" style={{ background: "rgba(34, 197, 94, 0.12)", color: "#22c55e" }}><FiDollarSign /></div>
          <div>
            <span>Settled Revenue</span>
            <strong>${stats.total.toFixed(2)}</strong>
            <small>Completed bills</small>
          </div>
        </article>
        <article className="metric-card">
          <div className="metric-icon" style={{ background: "rgba(245, 158, 11, 0.12)", color: "#f59e0b" }}><FiClock /></div>
          <div>
            <span>Pending Settlements</span>
            <strong>${stats.pending.toFixed(2)}</strong>
            <small>Unpaid table tickets</small>
          </div>
        </article>
        <article className="metric-card">
          <div className="metric-icon" style={{ background: "rgba(37, 99, 235, 0.12)", color: "var(--primary)" }}><MdOutlinePayments /></div>
          <div>
            <span>Total Bills</span>
            <strong>{transactions.length}</strong>
            <small>Active & completed tables</small>
          </div>
        </article>
      </section>

      <section className="panel">
        <div className="management-toolbar">
          <div className="customer-search">
            <FiSearch />
            <input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search transaction, order, customer"
            />
          </div>
          <div className="category-tabs">
            {filters.map((filter) => (
              <button
                className={filter === activeFilter ? "category-tab active" : "category-tab"}
                type="button"
                key={filter}
                onClick={() => setActiveFilter(filter)}
              >
                {filter === "Paid" ? "Completed" : filter === "Unpaid" ? "Awaiting Settlement" : filter} ({counts[filter]})
              </button>
            ))}
          </div>
        </div>

        <div className="order-management-list" style={{ padding: "16px" }}>
          {filteredPayments.length === 0 ? (
            <div className="empty-cart">
              <MdOutlinePayments size={48} />
              <strong>No transaction matches found</strong>
            </div>
          ) : (
            filteredPayments.map((payment) => (
              <article className="order-management-card" key={payment.id} style={{ display: "flex", border: "1px solid var(--border)", borderRadius: "8px", background: "var(--surface)" }}>
                <div className="order-card-main">
                  <div className="order-title-row">
                    <div>
                      <h2>{payment.id}</h2>
                      <span>Order: {payment.orderId} • {payment.table} • {payment.time}</span>
                    </div>
                    <em className={`status-pill ${payment.status === "Paid" ? "completed" : "pending"}`}>{payment.status === "Paid" ? "Completed" : "Unpaid"}</em>
                  </div>
                  <div style={{ marginTop: "12px" }}>
                    <p>Customer: <strong>{payment.customer || "Walk-in Guest"}</strong></p>
                    <p style={{ marginTop: "4px", fontSize: "14px", color: "var(--muted)" }}>Method: {payment.method}</p>
                  </div>
                </div>

                <div className="order-card-side" style={{ borderLeft: "1px solid var(--border)" }}>
                  <strong style={{ fontSize: "24px", color: "var(--text)" }}>${payment.amount.toFixed(2)}</strong>
                  <span>{payment.method}</span>
                  <div className="admin-actions vertical-actions" style={{ marginTop: "12px" }}>
                    {payment.status === "Unpaid" && (
                      <button type="button" onClick={() => handleApprove(payment.orderId, payment.id)} style={{ background: "var(--success)", color: "white" }}>
                        <FiCheckCircle /> Confirm Settlement
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </main>
  );
}

export default Payments;
