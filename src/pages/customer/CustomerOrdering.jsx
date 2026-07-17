import { useMemo, useState } from "react";
import { FiMinus, FiPlus, FiSearch, FiShoppingBag, FiTrash2, FiUser, FiPhone, FiCheck, FiStar, FiClock } from "react-icons/fi";
import { MdOutlineRestaurantMenu, MdTableBar, MdPayments, MdOutlineFeedback } from "react-icons/md";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { useHotelState } from "../../hooks/useHotelState";
import { addOrder, addReview } from "../../lib/state";

const formatCurrency = (value) => `$${value.toFixed(2)}`;

function CustomerOrdering() {
  const { menu, orders, reviews } = useHotelState();

  // Detect table number from URL search parameter directly during state initialization
  const [tableParam] = useState(() => {
    const params = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
    return params.get("table") || "";
  });

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [cart, setCart] = useState([]);
  
  // Customization dialog state
  const [customizingItem, setCustomizingItem] = useState(null);
  const [customizations, setCustomizations] = useState({
    spiceLevel: "Medium",
    extras: [],
    specialNotes: "",
  });

  const [customerInfo, setCustomerInfo] = useState(() => ({
    tableNumber: tableParam,
    customerName: "",
    phone: "",
    notes: "",
  }));

  const [paymentMethod, setPaymentMethod] = useState("Cash"); // Cash, Chapa
  const [chapaPaying, setChapaPaying] = useState(false);
  const [orderSessionIds, setOrderSessionIds] = useState(() => {
    const saved = localStorage.getItem("tabletap_session_orders");
    return saved ? JSON.parse(saved) : [];
  });
  const [isTrackerExpanded, setIsTrackerExpanded] = useState(false);

  // Review submission state
  const [newReview, setNewReview] = useState({
    rating: 5,
    comment: "",
  });

  // Track customer order history
  const activeSessionOrders = useMemo(() => {
    return orders.filter((o) => orderSessionIds.includes(o.id));
  }, [orders, orderSessionIds]);

  const categories = useMemo(() => {
    const cats = new Set(["All"]);
    menu.forEach((item) => {
      if (item.category) cats.add(item.category);
    });
    return Array.from(cats);
  }, [menu]);

  const filteredItems = useMemo(() => {
    return menu.filter((item) => {
      if (item.status !== "Available") return false;
      const matchesCategory = selectedCategory === "All" || item.category === selectedCategory;
      const matchesSearch = `${item.name} ${item.description}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [menu, selectedCategory, searchTerm]);

  const subtotal = cart.reduce((total, item) => total + item.totalPrice, 0);
  const serviceFee = cart.length > 0 ? 1.25 : 0;
  const total = subtotal + serviceFee;

  const updateCustomerInfo = (event) => {
    const { name, value } = event.target;
    setCustomerInfo((currentInfo) => ({ ...currentInfo, [name]: value }));
  };

  const handleOpenCustomize = (menuItem) => {
    setCustomizingItem(menuItem);
    setCustomizations({
      spiceLevel: "Medium",
      extras: [],
      specialNotes: "",
    });
  };

  const toggleExtra = (extraName, price) => {
    setCustomizations((prev) => {
      const exists = prev.extras.find((e) => e.name === extraName);
      if (exists) {
        return { ...prev, extras: prev.extras.filter((e) => e.name !== extraName) };
      } else {
        return { ...prev, extras: [...prev.extras, { name: extraName, price }] };
      }
    });
  };

  const handleConfirmCustomize = () => {
    const extraCost = customizations.extras.reduce((sum, e) => sum + e.price, 0);
    const itemPrice = customizingItem.price + extraCost;

    const cartItem = {
      id: `${customizingItem.id}-${Date.now()}`,
      menuItemId: customizingItem.id,
      name: customizingItem.name,
      basePrice: customizingItem.price,
      price: itemPrice,
      quantity: 1,
      totalPrice: itemPrice,
      customizations: { ...customizations },
    };

    setCart((prev) => [...prev, cartItem]);
    toast.success(`${customizingItem.name} customized & added`);
    setCustomizingItem(null);
  };

  const changeQuantity = (cartId, direction) => {
    setCart((currentCart) =>
      currentCart
        .map((item) => {
          if (item.id !== cartId) return item;
          const newQty = item.quantity + direction;
          return {
            ...item,
            quantity: newQty,
            totalPrice: item.price * newQty,
          };
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (cartId) => {
    setCart((currentCart) => currentCart.filter((item) => item.id !== cartId));
  };

  const submitOrder = (event) => {
    event.preventDefault();

    if (cart.length === 0) {
      toast.error("Add at least one item to your order");
      return;
    }

    if (!customerInfo.tableNumber.trim()) {
      toast.error("Enter your table number");
      return;
    }

    const orderData = {
      table: customerInfo.tableNumber,
      customer: customerInfo.customerName || "Walk-in Guest",
      phone: customerInfo.phone || "",
      notes: customerInfo.notes,
      items: cart.map((c) => {
        const extraNames = c.customizations.extras.map((e) => e.name).join(", ");
        const customDetails = [
          `Spice: ${c.customizations.spiceLevel}`,
          extraNames ? `Extras: ${extraNames}` : null,
          c.customizations.specialNotes ? `Note: ${c.customizations.specialNotes}` : null,
        ].filter(Boolean).join(" | ");

        return `${c.name} x${c.quantity} (${customDetails})`;
      }),
      total: total,
      paymentMethod: paymentMethod,
    };

    if (paymentMethod === "Chapa") {
      setChapaPaying(true);
      toast.loading("Redirecting to Chapa secure authorization...", { id: "chapa" });
      setTimeout(() => {
        toast.dismiss("chapa");
        const created = addOrder(orderData);
        setOrderSessionIds((prev) => {
          const updated = [created.id, ...prev];
          localStorage.setItem("tabletap_session_orders", JSON.stringify(updated));
          return updated;
        });
        setIsTrackerExpanded(true);
        toast.success(`Chapa checkout successful! Paid $${total.toFixed(2)}`);
        setChapaPaying(false);
        setCart([]);
        setCustomerInfo({ tableNumber: tableParam, customerName: "", phone: "", notes: "" });
      }, 1800);
    } else {
      const created = addOrder(orderData);
      setOrderSessionIds((prev) => {
        const updated = [created.id, ...prev];
        localStorage.setItem("tabletap_session_orders", JSON.stringify(updated));
        return updated;
      });
      setIsTrackerExpanded(true);
      toast.success(`Order placed! Pay at cashier when you finish.`);
      setCart([]);
      setCustomerInfo({ tableNumber: tableParam, customerName: "", phone: "", notes: "" });
    }
  };

  const handleSubmitReview = (e) => {
    e.preventDefault();
    if (!newReview.comment.trim()) {
      toast.error("Please add a comment");
      return;
    }
    addReview({
      customerName: customerInfo.customerName || "Anonymous Guest",
      rating: newReview.rating,
      comment: newReview.comment,
    });
    toast.success("Thank you for your rating and feedback!");
    setNewReview({ rating: 5, comment: "" });
  };

  return (
    <main className="customer-order-page" style={{ paddingBottom: "80px" }}>
      <section className="customer-hero">
        <div>
          <p className="eyebrow">QR Table Ordering</p>
          <h1>Browse our delicious menu and order right from your seat.</h1>
          <p>
            Avoid long wait lines! Choose meals, drinks, customize toppings, check estimated kitchen preparation times, and check out securely.
          </p>
        </div>
        <div className="customer-hero-card">
          <MdOutlineRestaurantMenu />
          <strong>Instant Digital Service</strong>
          <span>No app required • Table {customerInfo.tableNumber || "unspecified"}</span>
        </div>
      </section>

      <section className="customer-order-shell">
        <div className="menu-browser">
          <div className="customer-toolbar">
            <div className="customer-search">
              <FiSearch />
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search food, drinks, desserts..."
              />
            </div>
            <div className="category-tabs" aria-label="Menu categories">
              {categories.map((category) => (
                <button
                  className={category === selectedCategory ? "category-tab active" : "category-tab"}
                  type="button"
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          <div className="customer-menu-grid">
            {filteredItems.map((item, index) => (
              <motion.article
                className="food-card"
                key={item.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: index * 0.03 }}
              >
                <div className="food-card-top">
                  <span>{item.category}</span>
                  <em>{item.ordersToday > 30 ? "🔥 Popular" : "Available"}</em>
                </div>
                <h2>{item.name}</h2>
                <p>{item.description}</p>
                <div className="food-meta">
                  <strong style={{ color: "var(--primary)", fontSize: "18px" }}>{formatCurrency(item.price)}</strong>
                  <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                    <FiClock size={12} /> {item.prepTime || "15 min"}
                  </span>
                </div>
                <button className="add-cart-button" type="button" onClick={() => handleOpenCustomize(item)}>
                  <FiPlus /> Order
                </button>
              </motion.article>
            ))}
          </div>

          {/* User Order Tracking Section */}
          {activeSessionOrders.length > 0 && (
            <section className="panel" style={{ marginTop: "40px" }}>
              <div className="panel-header">
                <h2 style={{ fontSize: "18px", fontWeight: 700, display: "flex", alignItems: "center", gap: "8px" }}>
                  <FiClock style={{ color: "var(--primary)" }} /> Active Order Tracker
                </h2>
                <span>Keep this tab open to track delivery</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginTop: "16px" }}>
                {activeSessionOrders.map((order) => (
                  <article key={order.id} style={{ border: "1px solid var(--border)", borderRadius: "8px", padding: "16px", background: "var(--surface-soft)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <strong style={{ fontSize: "16px" }}>{order.id}</strong>
                        <span style={{ marginLeft: "8px", color: "var(--muted)", fontSize: "13px" }}>{order.time}</span>
                      </div>
                      <em className={`status-pill ${order.status.toLowerCase()}`}>{order.status}</em>
                    </div>
                    
                    <ul style={{ margin: "12px 0", paddingLeft: "16px", fontSize: "13px", color: "var(--text)" }}>
                      {order.items.map((it, idx) => <li key={idx}>{it}</li>)}
                    </ul>

                    {/* Progress indicator */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "4px", marginTop: "12px" }}>
                      {["Pending", "Preparing", "Ready", "Completed"].map((st, i) => {
                        const states = ["Pending", "Preparing", "Ready", "Completed"];
                        const currentIndex = states.indexOf(order.status);
                        const isReached = currentIndex >= i;
                        return (
                          <div key={st} style={{ textAlign: "center" }}>
                            <div style={{ height: "4px", borderRadius: "2px", background: isReached ? "var(--primary)" : "var(--border)", marginBottom: "4px" }} />
                            <span style={{ fontSize: "11px", fontWeight: isReached ? 700 : 500, color: isReached ? "var(--primary)" : "var(--muted)" }}>{st}</span>
                          </div>
                        );
                      })}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* Feedback & Review Form */}
          <section className="panel" style={{ marginTop: "40px" }}>
            <div className="panel-header">
              <h2 style={{ fontSize: "18px", fontWeight: 700, display: "flex", alignItems: "center", gap: "8px" }}>
                <MdOutlineFeedback style={{ color: "var(--primary)", fontSize: "20px" }} /> Leave a Review
              </h2>
              <span>Tell us about your culinary experience</span>
            </div>
            <form onSubmit={handleSubmitReview} style={{ marginTop: "16px", display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ fontSize: "14px", fontWeight: 600 }}>Rating:</span>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    onClick={() => setNewReview((prev) => ({ ...prev, rating: star }))}
                    style={{ background: "transparent", border: 0, padding: "2px", color: star <= newReview.rating ? "#f59e0b" : "var(--border)" }}
                  >
                    <FiStar size={24} fill={star <= newReview.rating ? "#f59e0b" : "none"} />
                  </button>
                ))}
              </div>
              <textarea
                value={newReview.comment}
                onChange={(e) => setNewReview((prev) => ({ ...prev, comment: e.target.value }))}
                placeholder="How was your meal? Spice levels? Delivery times?..."
                style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid var(--border)", minHeight: "80px", outline: "none" }}
              />
              <button className="primary-button" type="submit" style={{ alignSelf: "flex-end" }}>
                Submit Review
              </button>
            </form>

            {/* Display list of recent reviews */}
            <div style={{ marginTop: "24px", borderTop: "1px solid var(--border)", paddingTop: "16px" }}>
              <h3 style={{ fontSize: "15px", fontWeight: 700, marginBottom: "12px" }}>Guest Guestbook ({reviews.length})</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {reviews.slice(0, 3).map((rev) => (
                  <div key={rev.id} style={{ fontSize: "13px", padding: "10px", background: "var(--surface-soft)", borderRadius: "6px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                      <strong>{rev.customerName}</strong>
                      <span style={{ color: "#f59e0b", display: "flex", alignItems: "center", gap: "2px" }}>
                        <FiStar fill="#f59e0b" size={12} /> {rev.rating}
                      </span>
                    </div>
                    <p style={{ color: "var(--text)" }}>"{rev.comment}"</p>
                    <small style={{ color: "var(--muted)", fontSize: "11px", display: "block", marginTop: "4px" }}>{rev.time}</small>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        <aside className="order-panel">
          <div className="order-panel-header">
            <div>
              <p className="eyebrow">Your Cart</p>
              <h2>Items pending confirmation</h2>
            </div>
            <span className="cart-count">{cart.reduce((count, item) => count + item.quantity, 0)}</span>
          </div>

          <div className="cart-list" style={{ minHeight: "180px" }}>
            {cart.length === 0 ? (
              <div className="empty-cart">
                <FiShoppingBag />
                <strong>Your cart is empty</strong>
                <span>Add meals or beverages to begin.</span>
              </div>
            ) : (
              cart.map((item) => (
                <div className="cart-item" key={item.id} style={{ display: "block", borderBottom: "1px solid var(--border)", padding: "12px 0" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <strong style={{ fontSize: "15px" }}>{item.name}</strong>
                      <span style={{ display: "block", fontSize: "13px", color: "var(--primary)", fontWeight: 600 }}>{formatCurrency(item.price)}</span>
                    </div>
                    <button className="remove-item" type="button" onClick={() => removeItem(item.id)} aria-label="Remove item">
                      <FiTrash2 />
                    </button>
                  </div>
                  
                  {/* Selected customizations detail */}
                  <div style={{ margin: "6px 0", fontSize: "11px", color: "var(--muted)", background: "#f8fafc", padding: "6px", borderRadius: "4px" }}>
                    <p>🌶 Spice: {item.customizations.spiceLevel}</p>
                    {item.customizations.extras.length > 0 && (
                      <p>➕ Extras: {item.customizations.extras.map((e) => e.name).join(", ")}</p>
                    )}
                    {item.customizations.specialNotes && <p>✍ Notes: {item.customizations.specialNotes}</p>}
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "8px" }}>
                    <div className="quantity-control" style={{ margin: 0 }}>
                      <button type="button" onClick={() => changeQuantity(item.id, -1)}>
                        <FiMinus />
                      </button>
                      <span>{item.quantity}</span>
                      <button type="button" onClick={() => changeQuantity(item.id, 1)}>
                        <FiPlus />
                      </button>
                    </div>
                    <strong style={{ fontSize: "14px", color: "var(--text)" }}>{formatCurrency(item.totalPrice)}</strong>
                  </div>
                </div>
              ))
            )}
          </div>

          <form className="order-form" onSubmit={submitOrder} style={{ borderTop: "1px solid var(--border)", paddingTop: "16px" }}>
            <label className="field">
              <span>Table Number</span>
              <div className="input-shell">
                <MdTableBar />
                <input
                  name="tableNumber"
                  value={customerInfo.tableNumber}
                  onChange={updateCustomerInfo}
                  placeholder="Example: 12"
                  disabled={!!tableParam}
                  required
                />
              </div>
            </label>

            <div className="form-grid">
              <label className="field">
                <span>Guest Name</span>
                <div className="input-shell">
                  <FiUser />
                  <input
                    name="customerName"
                    value={customerInfo.customerName}
                    onChange={updateCustomerInfo}
                    placeholder="E.g. Amina"
                  />
                </div>
              </label>

              <label className="field">
                <span>Phone No.</span>
                <div className="input-shell">
                  <FiPhone />
                  <input
                    name="phone"
                    value={customerInfo.phone}
                    onChange={updateCustomerInfo}
                    placeholder="For alerts"
                  />
                </div>
              </label>
            </div>

            <label className="field">
              <span>Kitchen Instructions</span>
              <textarea
                name="notes"
                value={customerInfo.notes}
                onChange={updateCustomerInfo}
                placeholder="E.g. No seafood allergies, please keep dressing on the side."
              />
            </label>

            <div className="field">
              <span>Payment Option</span>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginTop: "4px" }}>
                <button
                  type="button"
                  className={paymentMethod === "Cash" ? "category-tab active" : "category-tab"}
                  onClick={() => setPaymentMethod("Cash")}
                  style={{ height: "40px" }}
                >
                  Pay at Cashier
                </button>
                <button
                  type="button"
                  className={paymentMethod === "Chapa" ? "category-tab active" : "category-tab"}
                  onClick={() => setPaymentMethod("Chapa")}
                  style={{ height: "40px", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}
                >
                  <MdPayments /> Chapa Pay
                </button>
              </div>
            </div>

            <div className="order-total" style={{ margin: "16px 0" }}>
              <span>Subtotal</span>
              <strong>{formatCurrency(subtotal)}</strong>
              <span>Service Fee</span>
              <strong>{formatCurrency(serviceFee)}</strong>
              <span>Total Bill</span>
              <strong>{formatCurrency(total)}</strong>
            </div>

            <button className="primary-button" type="submit" disabled={chapaPaying}>
              {chapaPaying ? "Authorizing Payment..." : paymentMethod === "Chapa" ? "Pay & Order with Chapa" : "Submit Table Order"}
            </button>
          </form>
        </aside>
      </section>

      {/* Customize Dialog / Modal */}
      <AnimatePresence>
        {customizingItem && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(16, 24, 40, 0.4)", backdropFilter: "blur(4px)", display: "grid", placeItems: "center", zIndex: 9999, padding: "16px" }}>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              style={{ background: "var(--surface)", padding: "24px", borderRadius: "12px", width: "100%", maxWidth: "460px", border: "1px solid var(--border)", boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1)" }}
            >
              <h2 style={{ fontSize: "18px", fontWeight: 700, marginBottom: "4px", color: "var(--text)" }}>Customize {customizingItem.name}</h2>
              <p style={{ fontSize: "13px", color: "var(--muted)", marginBottom: "16px" }}>{customizingItem.description}</p>

              {/* Spice selector */}
              <div style={{ marginBottom: "16px" }}>
                <span style={{ fontSize: "14px", fontWeight: 600, display: "block", marginBottom: "8px" }}>🌶 Spice Preference</span>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "6px" }}>
                  {["Mild", "Medium", "Spicy", "Extra Hot"].map((spice) => (
                    <button
                      key={spice}
                      type="button"
                      className={customizations.spiceLevel === spice ? "category-tab active" : "category-tab"}
                      onClick={() => setCustomizations((prev) => ({ ...prev, spiceLevel: spice }))}
                      style={{ height: "34px", fontSize: "12px" }}
                    >
                      {spice}
                    </button>
                  ))}
                </div>
              </div>

              {/* Extras Selector */}
              <div style={{ marginBottom: "16px" }}>
                <span style={{ fontSize: "14px", fontWeight: 600, display: "block", marginBottom: "8px" }}>➕ Optional Additions</span>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {[
                    { name: "Extra Cheese", price: 1.5 },
                    { name: "Fresh Avocado", price: 1.0 },
                    { name: "Crispy Bacon", price: 2.0 },
                  ].map((extra) => {
                    const isChecked = !!customizations.extras.find((e) => e.name === extra.name);
                    return (
                      <button
                        key={extra.name}
                        type="button"
                        onClick={() => toggleExtra(extra.name, extra.price)}
                        style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", padding: "10px 14px", borderRadius: "8px", border: isChecked ? "1.5px solid var(--primary)" : "1px solid var(--border)", background: isChecked ? "rgba(37, 99, 235, 0.04)" : "transparent", textAlign: "left" }}
                      >
                        <span style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", fontWeight: 500, color: "var(--text)" }}>
                          <span style={{ width: "16px", height: "16px", borderRadius: "3px", border: "1px solid var(--border)", display: "grid", placeItems: "center", background: isChecked ? "var(--primary)" : "transparent", color: "white" }}>
                            {isChecked && <FiCheck size={12} />}
                          </span>
                          {extra.name}
                        </span>
                        <strong style={{ fontSize: "13px", color: "var(--primary)" }}>+{formatCurrency(extra.price)}</strong>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Special details */}
              <div style={{ marginBottom: "20px" }}>
                <span style={{ fontSize: "14px", fontWeight: 600, display: "block", marginBottom: "8px" }}>✍ Custom Instructions</span>
                <input
                  type="text"
                  value={customizations.specialNotes}
                  onChange={(e) => setCustomizations((prev) => ({ ...prev, specialNotes: e.target.value }))}
                  placeholder="Example: sauce on the side, well done"
                  style={{ width: "100%", padding: "10px 14px", borderRadius: "8px", border: "1px solid var(--border)", outline: "none", fontSize: "13px" }}
                />
              </div>

              {/* Bottom confirmation actions */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setCustomizingItem(null)}
                  style={{ minHeight: "38px", padding: "0 16px" }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="primary-button"
                  onClick={handleConfirmCustomize}
                  style={{ minHeight: "38px", padding: "0 20px" }}
                >
                  Confirm & Add
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Floating Live Order Status Tracker */}
      {activeSessionOrders.length > 0 && (
        <div 
          className="live-order-dock"
          style={{ 
            position: "fixed", 
            bottom: "20px", 
            right: "20px", 
            zIndex: 9999, 
            maxWidth: "380px", 
            width: "calc(100vw - 40px)",
            fontFamily: "Inter, sans-serif" 
          }}
        >
          <AnimatePresence>
            {!isTrackerExpanded ? (
              // Collapsed Pill
              <motion.button
                key="collapsed"
                initial={{ opacity: 0, scale: 0.9, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 10 }}
                onClick={() => setIsTrackerExpanded(true)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "12px 18px",
                  borderRadius: "30px",
                  background: "var(--sidebar)",
                  color: "white",
                  border: "none",
                  boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.3), 0 4px 6px -2px rgba(0, 0, 0, 0.2)",
                  fontWeight: "bold",
                  fontSize: "14px",
                  width: "100%",
                  justifyContent: "space-between"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
                  </span>
                  <span>Track Live Order ({activeSessionOrders[0].id})</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <span style={{ 
                    fontSize: "11px", 
                    background: "var(--sidebar-soft)", 
                    padding: "3px 8px", 
                    borderRadius: "12px",
                    color: "var(--primary)",
                    fontWeight: "bold"
                  }}>
                    {activeSessionOrders[0].status}
                  </span>
                  <FiPlus size={16} />
                </div>
              </motion.button>
            ) : (
              // Expanded detailed tracking card
              <motion.div
                key="expanded"
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                style={{
                  background: "var(--surface)",
                  borderRadius: "16px",
                  border: "1px solid var(--border)",
                  boxShadow: "0 20px 25px -5px rgba(0,0,0,0.15), 0 10px 10px -5px rgba(0,0,0,0.1)",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column"
                }}
              >
                {/* Header Row */}
                <div style={{ 
                  background: "var(--sidebar)", 
                  color: "white", 
                  padding: "14px 18px", 
                  display: "flex", 
                  justifyContent: "space-between", 
                  alignItems: "center" 
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <FiClock style={{ color: "var(--primary)", fontSize: "18px" }} />
                    <div>
                      <strong style={{ fontSize: "14px", display: "block" }}>Live Order Status</strong>
                      <span style={{ fontSize: "11px", color: "#9ca3af" }}>Table {activeSessionOrders[0].table} • {activeSessionOrders[0].id}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsTrackerExpanded(false)}
                    style={{
                      background: "rgba(255,255,255,0.1)",
                      border: "none",
                      color: "white",
                      width: "24px",
                      height: "24px",
                      borderRadius: "50%",
                      display: "grid",
                      placeItems: "center",
                      fontSize: "16px",
                      cursor: "pointer"
                    }}
                  >
                    &minus;
                  </button>
                </div>

                {/* Content Block */}
                <div style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "14px" }}>
                  {/* Status Timeline */}
                  <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: "16px", paddingLeft: "12px", borderLeft: "2px solid var(--border)", marginLeft: "8px" }}>
                    {[
                      { statusName: "Pending", title: "Order Submitted", desc: "Awaiting confirmation from staff." },
                      { statusName: "Preparing", title: "Chef Cooking", desc: "Your meal is being prepared with fresh ingredients." },
                      { statusName: "Ready", title: "Dish Ready", desc: "Food is hot and being brought to your table!" },
                      { statusName: "Completed", title: "Delivered", desc: "Enjoy your meal! Let us know if you need anything else." }
                    ].map((step, idx) => {
                      const states = ["Pending", "Preparing", "Ready", "Completed"];
                      const currentStatus = activeSessionOrders[0].status;
                      const isCancelledStatus = currentStatus === "Cancelled";
                      const stepIndex = states.indexOf(step.statusName);
                      const currentStatusIndex = states.indexOf(currentStatus);
                      
                      const isCurrent = currentStatus === step.statusName;
                      const isPast = currentStatusIndex > stepIndex;
                      
                      let dotColor = "var(--border)";
                      let titleColor = "var(--muted)";
                      let pulseClass = "";

                      if (isCancelledStatus) {
                        if (idx === 0) {
                          dotColor = "#ef4444";
                          titleColor = "#ef4444";
                        }
                      } else {
                        if (isCurrent) {
                          dotColor = "var(--primary)";
                          titleColor = "var(--primary)";
                          pulseClass = "animate-pulse";
                        } else if (isPast) {
                          dotColor = "var(--success)";
                          titleColor = "var(--text)";
                        }
                      }

                      return (
                        <div key={step.statusName} style={{ position: "relative" }}>
                          {/* Circle indicator */}
                          <div 
                            style={{ 
                              position: "absolute", 
                              left: "-21px", 
                              top: "4px", 
                              width: "16px", 
                              height: "16px", 
                              borderRadius: "50%", 
                              background: dotColor,
                              border: "3px solid var(--surface)",
                              boxShadow: "0 0 0 1px " + dotColor,
                              transition: "all 0.3s"
                            }} 
                            className={pulseClass}
                          />
                          <div style={{ marginLeft: "12px" }}>
                            <strong style={{ fontSize: "13px", display: "block", color: titleColor, fontWeight: isCurrent ? 700 : 500 }}>
                              {step.title} {isCurrent && "• Active"}
                            </strong>
                            <span style={{ fontSize: "11px", color: "var(--muted)", display: "block", marginTop: "2px" }}>
                              {isCurrent && isCancelledStatus ? "This order was cancelled by restaurant team." : step.desc}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Cancelled edge case */}
                  {activeSessionOrders[0].status === "Cancelled" && (
                    <div style={{ background: "rgba(239, 68, 68, 0.1)", borderLeft: "3px solid #ef4444", padding: "10px", borderRadius: "6px", fontSize: "12px", color: "#b91c1c" }}>
                      <strong>Order Cancelled</strong>
                      <p style={{ margin: "2px 0 0 0" }}>Please contact server or manager at the billing counter to resolve any issues.</p>
                    </div>
                  )}

                  {/* Item Summary */}
                  <div style={{ borderTop: "1px solid var(--border)", paddingTop: "12px" }}>
                    <span style={{ fontSize: "11px", color: "var(--muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.5px" }}>Items Ordered</span>
                    <ul style={{ paddingLeft: "16px", fontSize: "12px", color: "var(--text)", margin: "4px 0 0 0" }}>
                      {activeSessionOrders[0].items.map((it, i) => (
                        <li key={i} style={{ marginBottom: "2px" }}>{it}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Footer details */}
                <div style={{ padding: "10px 16px", background: "var(--surface-soft)", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "11px", color: "var(--muted)" }}>Keep this browser tab open to receive updates.</span>
                  <button 
                    onClick={() => setIsTrackerExpanded(false)}
                    style={{ background: "transparent", border: "none", color: "var(--primary)", fontSize: "11px", fontWeight: "bold", cursor: "pointer" }}
                  >
                    Minimize
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </main>
  );
}

export default CustomerOrdering;
