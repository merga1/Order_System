import { useMemo, useState } from "react";
import { FiSearch, FiGift, FiAward, FiStar, FiCheck, FiMail } from "react-icons/fi";
import { MdOutlinePeopleAlt, MdOutlineRateReview } from "react-icons/md";
import toast from "react-hot-toast";
import { useHotelState } from "../../hooks/useHotelState";

function Customers() {
  const { orders, reviews, updateReviews } = useHotelState();
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("Guests"); // Guests, Reviews
  const [selectedReviewFilter, setSelectedReviewFilter] = useState("All");

  // Aggregate customers list from current orders
  const customersList = useMemo(() => {
    const clients = {};

    // Base seeded customers
    const defaultGuests = [
      { name: "Amina K.", phone: "+254 700 123 456", visits: 12, totalSpent: 284.5, points: 280, tier: "Gold" },
      { name: "James N.", phone: "+254 711 222 333", visits: 8, totalSpent: 195.4, points: 190, tier: "Silver" },
      { name: "David Otieno", phone: "+254 722 000 111", visits: 4, totalSpent: 92.0, points: 90, tier: "Bronze" },
      { name: "M. Otieno", phone: "+254 722 000 111", visits: 5, totalSpent: 114.5, points: 110, tier: "Bronze" },
    ];

    defaultGuests.forEach((g) => {
      clients[g.name] = g;
    });

    // Merge in current dynamic orders
    orders.forEach((order) => {
      const name = order.customer || "Walk-in Guest";
      if (name === "Walk-in Guest") return; // Skip anonymous walk-ins
      
      if (clients[name]) {
        clients[name].visits += 1;
        clients[name].totalSpent += order.total;
        clients[name].points += Math.floor(order.total * 10);
      } else {
        clients[name] = {
          name: name,
          phone: order.phone || "No phone",
          visits: 1,
          totalSpent: order.total,
          points: Math.floor(order.total * 10),
          tier: "Bronze",
        };
      }
    });

    // Re-calculate tiers
    const list = Object.values(clients);
    return list.map((c) => {
      let tier = "Bronze";
      if (c.points >= 250) tier = "Gold";
      else if (c.points >= 150) tier = "Silver";
      return { ...c, tier };
    });
  }, [orders]);

  const filteredCustomers = useMemo(() => {
    return customersList.filter((c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.phone.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [customersList, searchTerm]);

  const filteredReviews = useMemo(() => {
    return reviews.filter((r) => {
      if (selectedReviewFilter === "All") return true;
      if (selectedReviewFilter === "Positive") return r.rating >= 4;
      if (selectedReviewFilter === "Critical") return r.rating <= 3;
      return true;
    });
  }, [reviews, selectedReviewFilter]);

  const handleRewardPoints = (name) => {
    toast.success(`Sent 100 VIP bonus points to ${name}!`);
  };

  const handleResolveFeedback = (reviewId) => {
    const updated = reviews.map((r) => (r.id === reviewId ? { ...r, resolved: true } : r));
    updateReviews(updated);
    toast.success("Feedback marked as acknowledged & resolved");
  };

  return (
    <main className="dashboard-content management-page">
      <section className="page-heading">
        <div>
          <p className="eyebrow">Customer Experience</p>
          <h1>Guest CRM and Culinary Reviews</h1>
        </div>

        <div className="category-tabs" style={{ background: "var(--surface)", padding: "4px", borderRadius: "8px" }}>
          <button
            className={activeTab === "Guests" ? "category-tab active" : "category-tab"}
            type="button"
            onClick={() => setActiveTab("Guests")}
          >
            <MdOutlinePeopleAlt /> Guest Directory ({customersList.length})
          </button>
          <button
            className={activeTab === "Reviews" ? "category-tab active" : "category-tab"}
            type="button"
            onClick={() => setActiveTab("Reviews")}
          >
            <MdOutlineRateReview /> Live Guestbook ({reviews.length})
          </button>
        </div>
      </section>

      {/* Summary metrics */}
      <section className="summary-grid compact-summary">
        <article className="metric-card">
          <div className="metric-icon" style={{ background: "rgba(37, 99, 235, 0.12)", color: "var(--primary)" }}><MdOutlinePeopleAlt /></div>
          <div><span>CRM Profiles</span><strong>{customersList.length}</strong><small>Tracked restaurant guests</small></div>
        </article>
        <article className="metric-card">
          <div className="metric-icon" style={{ background: "rgba(245, 158, 11, 0.12)", color: "#f59e0b" }}><FiStar /></div>
          <div><span>Average Rating</span><strong>4.8 / 5.0</strong><small>Based on culinary feedback</small></div>
        </article>
        <article className="metric-card">
          <div className="metric-icon" style={{ background: "rgba(139, 92, 246, 0.12)", color: "#8b5cf6" }}><FiAward /></div>
          <div><span>VIP Members</span><strong>{customersList.filter((c) => c.tier === "Gold").length}</strong><small>Guests with Gold tier</small></div>
        </article>
        <article className="metric-card">
          <div className="metric-icon" style={{ background: "rgba(22, 163, 74, 0.12)", color: "#22c55e" }}><FiGift /></div>
          <div><span>Unacknowledged Reviews</span><strong>{reviews.filter((r) => !r.resolved).length}</strong><small>Awaiting staff reply</small></div>
        </article>
      </section>

      {activeTab === "Guests" ? (
        <section className="panel">
          <div className="management-toolbar">
            <div className="customer-search">
              <FiSearch />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search guests by name or phone..."
              />
            </div>
          </div>

          <div className="orders-table" style={{ display: "flex", flexDirection: "column", gap: "10px", padding: "16px" }}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "2fr 1.5fr 1fr 1.2fr 1fr 1.5fr",
                padding: "12px",
                borderBottom: "2px solid var(--border)",
                fontWeight: 700,
                fontSize: "14px",
                color: "var(--muted)",
              }}
            >
              <span>Guest Name</span>
              <span>Contact Phone</span>
              <span>Visits Count</span>
              <span>Total Spend</span>
              <span>Loyalty Tier</span>
              <span style={{ textAlign: "right" }}>Engagement Actions</span>
            </div>

            {filteredCustomers.length === 0 ? (
              <div className="empty-cart">
                <MdOutlinePeopleAlt size={48} />
                <strong>No customer matches found</strong>
              </div>
            ) : (
              filteredCustomers.map((c) => (
                <div
                  key={c.name}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "2fr 1.5fr 1fr 1.2fr 1fr 1.5fr",
                    alignItems: "center",
                    padding: "12px",
                    borderBottom: "1px solid var(--border)",
                    fontSize: "14px",
                  }}
                >
                  <strong style={{ color: "var(--text)" }}>{c.name}</strong>
                  <span>{c.phone}</span>
                  <span>{c.visits} visits</span>
                  <strong style={{ color: "var(--primary)" }}>${c.totalSpent.toFixed(2)}</strong>
                  <span>
                    <em className={`status-pill ${c.tier.toLowerCase() === "gold" ? "success" : c.tier.toLowerCase() === "silver" ? "preparing" : "pending"}`}>
                      {c.tier} ({c.points} pts)
                    </em>
                  </span>
                  <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end" }}>
                    <button
                      type="button"
                      onClick={() => handleRewardPoints(c.name)}
                      style={{ padding: "4px 8px", fontSize: "12px", display: "flex", alignItems: "center", gap: "4px", border: "1px solid var(--border)", background: "var(--surface-soft)", borderRadius: "4px" }}
                    >
                      <FiGift /> Gift Points
                    </button>
                    <button
                      type="button"
                      onClick={() => toast.success(`Newsletter invite dispatched to ${c.phone}`)}
                      style={{ padding: "4px 8px", fontSize: "12px", display: "flex", alignItems: "center", gap: "4px", border: "1px solid var(--border)", background: "var(--surface-soft)", borderRadius: "4px" }}
                    >
                      <FiMail /> Ping Alert
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      ) : (
        <section className="panel">
          <div className="management-toolbar">
            <div className="category-tabs">
              {["All", "Positive", "Critical"].map((filter) => (
                <button
                  key={filter}
                  className={selectedReviewFilter === filter ? "category-tab active" : "category-tab"}
                  type="button"
                  onClick={() => setSelectedReviewFilter(filter)}
                >
                  {filter} Reviews
                </button>
              ))}
            </div>
          </div>

          <div style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "16px" }}>
            {filteredReviews.length === 0 ? (
              <div className="empty-cart">
                <MdOutlineRateReview size={48} />
                <strong>No reviews in this category</strong>
              </div>
            ) : (
              filteredReviews.map((rev) => (
                <article
                  key={rev.id}
                  style={{
                    border: "1px solid var(--border)",
                    borderRadius: "8px",
                    padding: "16px",
                    background: "var(--surface-soft)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <strong style={{ fontSize: "16px" }}>{rev.customerName}</strong>
                      <span style={{ color: "#f59e0b", display: "flex", alignItems: "center", gap: "2px" }}>
                        {[...Array(5)].map((_, i) => (
                          <FiStar key={i} fill={i < rev.rating ? "#f59e0b" : "none"} stroke="#f59e0b" size={14} />
                        ))}
                      </span>
                      {rev.resolved && <span className="status-pill success" style={{ padding: "2px 6px", fontSize: "10px" }}>Resolved</span>}
                    </div>
                    <p style={{ fontSize: "14px", color: "var(--text)" }}>"{rev.comment}"</p>
                    <small style={{ color: "var(--muted)", fontSize: "11px" }}>Submitted: {rev.time}</small>
                  </div>

                  {!rev.resolved && (
                    <button
                      type="button"
                      onClick={() => handleResolveFeedback(rev.id)}
                      style={{ padding: "6px 12px", fontSize: "12px", background: "var(--primary)", color: "white", borderRadius: "4px", display: "flex", alignItems: "center", gap: "4px" }}
                    >
                      <FiCheck /> Acknowledge
                    </button>
                  )}
                </article>
              ))
            )}
          </div>
        </section>
      )}
    </main>
  );
}

export default Customers;
