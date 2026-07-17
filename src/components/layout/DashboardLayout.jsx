import { useEffect, useRef } from "react";
import { Outlet } from "react-router-dom";
import Footer from "./Footer";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import { useHotelState } from "../../hooks/useHotelState";
import toast from "react-hot-toast";

function DashboardLayout() {
  const { orders } = useHotelState();
  const lastOrderCountRef = useRef(null);

  useEffect(() => {
    // On mount, initialize the ref with the current number of orders
    if (lastOrderCountRef.current === null) {
      lastOrderCountRef.current = orders.length;
      return;
    }

    // If orders increased, trigger notification for new orders
    if (orders.length > lastOrderCountRef.current) {
      const newOrdersCount = orders.length - lastOrderCountRef.current;
      const newOrders = orders.slice(0, newOrdersCount);

      newOrders.forEach((order) => {
        // Build items description
        const itemsSummary = order.items.map((it) => {
          if (typeof it === "string") return it;
          return `${it.name} x${it.quantity}`;
        }).join(", ");

        // Visual Toast Alert with action details
        toast.custom((t) => (
          <div
            id={`notif-toast-${order.id}`}
            className={`${
              t.visible ? "animate-enter" : "animate-leave"
            } max-w-md w-full bg-slate-900 text-white shadow-2xl rounded-xl pointer-events-auto flex border border-amber-500/30 ring-1 ring-black ring-opacity-5 p-4`}
            style={{
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.5)"
            }}
          >
            <div className="flex-1">
              <div className="flex items-start">
                <div className="flex-shrink-0 pt-0.5" style={{ fontSize: "24px" }}>
                  🔔
                </div>
                <div className="ml-3 flex-1">
                  <p className="text-sm font-bold text-amber-400" style={{ margin: 0, fontSize: "14px" }}>
                    New Customer Order: {order.id}
                  </p>
                  <p className="mt-1 text-xs text-gray-200" style={{ margin: "4px 0", fontSize: "12px" }}>
                    Table: <strong className="text-white">{order.table}</strong> • Guest: <strong className="text-white">{order.customer}</strong>
                  </p>
                  <p className="mt-1 text-xs text-gray-400 line-clamp-2" style={{ margin: 0, fontSize: "11px", color: "#9ca3af" }}>
                    Items: {itemsSummary}
                  </p>
                </div>
              </div>
            </div>
            <div className="flex border-l border-slate-800 ml-4 pl-4 items-center">
              <button
                type="button"
                onClick={() => toast.dismiss(t.id)}
                className="text-xs text-amber-400 font-semibold hover:text-amber-300 focus:outline-none"
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#f59e0b",
                  fontWeight: "bold",
                  fontSize: "12px",
                  cursor: "pointer"
                }}
              >
                Dismiss
              </button>
            </div>
          </div>
        ), { duration: 8000 });

        // Gentle synth beep sound
        try {
          const context = new (window.AudioContext || window.webkitAudioContext)();
          const osc = context.createOscillator();
          const gain = context.createGain();
          osc.connect(gain);
          gain.connect(context.destination);
          
          osc.type = "sine";
          // Play dual-tone sound (bell style)
          osc.frequency.setValueAtTime(523.25, context.currentTime); // C5
          osc.frequency.setValueAtTime(659.25, context.currentTime + 0.12); // E5
          gain.gain.setValueAtTime(0.06, context.currentTime);
          
          osc.start();
          osc.stop(context.currentTime + 0.3);
        } catch {
          // AudioContext might be blocked until user interaction
        }
      });
    }

    // Always update current order count reference
    lastOrderCountRef.current = orders.length;
  }, [orders]);

  return (
    <div className="dashboard-shell">
      <Sidebar />
      <div className="dashboard-main">
        <Navbar />
        <Outlet />
        <Footer />
      </div>
    </div>
  );
}

export default DashboardLayout;
