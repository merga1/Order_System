import { useMemo, useState } from "react";
import { FiTrendingUp, FiDollarSign, FiShoppingBag, FiUsers } from "react-icons/fi";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import toast from "react-hot-toast";
import { useHotelState } from "../../hooks/useHotelState";

function Reports() {
  const { orders, menu } = useHotelState();
  const [timeframe, setTimeframe] = useState("Weekly");

  // Dynamic calculations based on live orders
  const stats = useMemo(() => {
    const paidOrders = orders.filter((o) => o.payment === "Paid");
    const liveRevenue = paidOrders.reduce((sum, o) => sum + o.total, 0);

    const totalSales = 30406 + liveRevenue;
    const totalOrdersCount = 351 + orders.length;

    // Calculate average ticket price
    const averageCover = orders.length > 0
      ? (orders.reduce((sum, o) => sum + o.total, 0) / orders.length)
      : 32.4;

    return {
      totalSales,
      totalOrdersCount,
      averageCover,
    };
  }, [orders]);

  // Aggregate Category Data dynamically from real menu & orders
  const categoryData = useMemo(() => {
    const catMap = {
      Breakfast: 800,
      Mains: 4500,
      Grill: 2100,
      Drinks: 3100,
      Desserts: 1200,
    };

    // Parse live orders and add values
    orders.forEach((order) => {
      order.items.forEach((itemStr) => {
        const foodName = itemStr.split(" x")[0] || itemStr;
        const matchedMenuItem = menu.find((m) => m.name.toLowerCase().includes(foodName.toLowerCase()));
        if (matchedMenuItem && matchedMenuItem.category) {
          const category = matchedMenuItem.category;
          if (catMap[category] !== undefined) {
            catMap[category] += matchedMenuItem.price;
          } else {
            catMap[category] = matchedMenuItem.price;
          }
        }
      });
    });

    return Object.entries(catMap).map(([name, val]) => ({
      name,
      value: Number(val.toFixed(2)),
    }));
  }, [orders, menu]);

  // Dynamic Sales trend
  const dailyData = useMemo(() => {
    const liveRevenue = orders.filter((o) => o.payment === "Paid").reduce((sum, o) => sum + o.total, 0);
    return [
      { name: "Mon", sales: 2400, orders: 40 },
      { name: "Tue", sales: 1398, orders: 30 },
      { name: "Wed", sales: 9800 + liveRevenue, orders: 86 + orders.length },
      { name: "Thu", sales: 3908, orders: 48 },
      { name: "Fri", sales: 4800, orders: 55 },
      { name: "Sat", sales: 3800, orders: 42 },
      { name: "Sun", sales: 4300, orders: 50 },
    ];
  }, [orders]);

  return (
    <main className="dashboard-content management-page">
      <section className="page-heading">
        <div>
          <p className="eyebrow">Analytics Dashboard</p>
          <h1>Hotel Food & Table Sales Reports</h1>
        </div>
        <div className="category-tabs" style={{ background: "var(--surface)", padding: "4px", borderRadius: "8px" }}>
          {["Daily", "Weekly", "Monthly"].map((time) => (
            <button
              className={time === timeframe ? "category-tab active" : "category-tab"}
              type="button"
              key={time}
              onClick={() => {
                setTimeframe(time);
                toast.success(`Switched reports view to ${time}`);
              }}
            >
              {time}
            </button>
          ))}
        </div>
      </section>

      <section className="summary-grid compact-summary">
        <article className="metric-card">
          <div className="metric-icon" style={{ background: "rgba(34, 197, 94, 0.12)", color: "#22c55e" }}><FiDollarSign /></div>
          <div>
            <span>Total Sales</span>
            <strong>${stats.totalSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
            <small style={{ color: "var(--success)", display: "flex", alignItems: "center", gap: "2px" }}>
              <FiTrendingUp /> +14.6% vs last week
            </small>
          </div>
        </article>
        <article className="metric-card">
          <div className="metric-icon" style={{ background: "rgba(37, 99, 235, 0.12)", color: "var(--primary)" }}><FiShoppingBag /></div>
          <div>
            <span>Order Volume</span>
            <strong>{stats.totalOrdersCount} orders</strong>
            <small style={{ color: "var(--success)", display: "flex", alignItems: "center", gap: "2px" }}>
              <FiTrendingUp /> +9.4% vs last week
            </small>
          </div>
        </article>
        <article className="metric-card">
          <div className="metric-icon" style={{ background: "rgba(139, 92, 246, 0.12)", color: "#8b5cf6" }}><FiUsers /></div>
          <div>
            <span>Average Ticket</span>
            <strong>${stats.averageCover.toFixed(2)}</strong>
            <small style={{ color: "var(--success)", display: "flex", alignItems: "center", gap: "2px" }}>
              <FiTrendingUp /> +3.2% vs last week
            </small>
          </div>
        </article>
      </section>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(350px, 1fr))", gap: "24px", marginTop: "24px" }}>
        <section className="panel" style={{ minHeight: "350px", display: "flex", flexDirection: "column" }}>
          <h2 style={{ fontSize: "18px", fontWeight: "700", marginBottom: "16px", color: "var(--text)" }}>Sales and Performance Trend ({timeframe})</h2>
          <div style={{ flex: 1, minHeight: "250px" }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" stroke="var(--muted)" fontSize={12} />
                <YAxis stroke="var(--muted)" fontSize={12} />
                <Tooltip />
                <Line type="monotone" dataKey="sales" stroke="var(--primary)" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel" style={{ minHeight: "350px", display: "flex", flexDirection: "column" }}>
          <h2 style={{ fontSize: "18px", fontWeight: "700", marginBottom: "16px", color: "var(--text)" }}>Sales by Food Category</h2>
          <div style={{ flex: 1, minHeight: "250px" }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" stroke="var(--muted)" fontSize={12} />
                <YAxis stroke="var(--muted)" fontSize={12} />
                <Tooltip />
                <Bar dataKey="value" fill="var(--primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </main>
  );
}

export default Reports;
