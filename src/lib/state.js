import toast from "react-hot-toast";

// Helper to broadcast storage changes within the same tab
const broadcastStateChange = () => {
  window.dispatchEvent(new Event("hotel-state-update"));
};

// Default structures
const DEFAULT_MENU_ITEMS = [
  {
    id: "menu-1",
    name: "Swahili Breakfast Plate",
    category: "Breakfast",
    price: 9.5,
    status: "Available",
    prepTime: "12 min",
    ordersToday: 18,
    description: "Mandazi, eggs, sausage, fruit, and spiced tea.",
  },
  {
    id: "menu-2",
    name: "Chicken Biryani",
    category: "Mains",
    price: 14.75,
    status: "Available",
    prepTime: "22 min",
    ordersToday: 38,
    description: "Aromatic rice, tender chicken, raita, and kachumbari.",
  },
  {
    id: "menu-3",
    name: "Grilled Tilapia",
    category: "Grill",
    price: 17.25,
    status: "Available",
    prepTime: "25 min",
    ordersToday: 42,
    description: "Whole tilapia with lemon butter, ugali, and greens.",
  },
  {
    id: "menu-4",
    name: "Beef Burger Deluxe",
    category: "Mains",
    price: 12.9,
    status: "Available",
    prepTime: "18 min",
    ordersToday: 24,
    description: "House patty, cheddar, caramelized onions, and fries.",
  },
  {
    id: "menu-5",
    name: "Passion Mint Cooler",
    category: "Drinks",
    price: 4.8,
    status: "Available",
    prepTime: "5 min",
    ordersToday: 31,
    description: "Passion fruit, mint, lime, and sparkling water.",
  },
  {
    id: "menu-6",
    name: "Chocolate Lava Cake",
    category: "Desserts",
    price: 7.4,
    status: "Available",
    prepTime: "14 min",
    ordersToday: 12,
    description: "Warm chocolate cake with vanilla ice cream.",
  },
];

const DEFAULT_ORDERS = [
  {
    id: "ORD-1248",
    table: "Table 12",
    customer: "Amina K.",
    phone: "+254 700 123 456",
    status: "Pending",
    payment: "Unpaid",
    time: "2 min ago",
    timestamp: Date.now() - 120000,
    notes: "No onions, mild spice",
    items: [
      { name: "Chicken Biryani", quantity: 2, price: 14.75 },
      { name: "Passion Mint Cooler", quantity: 2, price: 4.8 },
    ],
    total: 39.1,
  },
  {
    id: "ORD-1247",
    table: "Table 04",
    customer: "James N.",
    phone: "+254 711 222 333",
    status: "Preparing",
    payment: "Paid",
    time: "9 min ago",
    timestamp: Date.now() - 540000,
    notes: "Serve drinks first",
    items: [
      { name: "Grilled Tilapia", quantity: 1, price: 17.25 },
      { name: "Chocolate Lava Cake", quantity: 1, price: 7.4 },
    ],
    total: 24.65,
  },
  {
    id: "ORD-1246",
    table: "Table 18",
    customer: "Walk-in Guest",
    phone: "",
    status: "Ready",
    payment: "Paid",
    time: "14 min ago",
    timestamp: Date.now() - 840000,
    notes: "Extra cutlery",
    items: [
      { name: "Beef Burger Deluxe", quantity: 3, price: 12.9 },
    ],
    total: 38.7,
  },
  {
    id: "ORD-1245",
    table: "Table 02",
    customer: "M. Otieno",
    phone: "+254 722 000 111",
    status: "Completed",
    payment: "Paid",
    time: "31 min ago",
    timestamp: Date.now() - 1860000,
    notes: "Receipt requested",
    items: [
      { name: "Swahili Breakfast Plate", quantity: 2, price: 9.5 },
      { name: "Passion Mint Cooler", quantity: 2, price: 4.8 },
    ],
    total: 28.6,
  },
];

const DEFAULT_TABLES = [
  { id: 1, name: "Table 01", seats: 2, zone: "Window", status: "Available", activeOrder: "None" },
  { id: 2, name: "Table 02", seats: 4, zone: "Main Hall", status: "Occupied", activeOrder: "ORD-1245" },
  { id: 3, name: "Table 03", seats: 4, zone: "Main Hall", status: "Reserved", activeOrder: "7:30 PM" },
  { id: 4, name: "Table 04", seats: 6, zone: "Patio", status: "Occupied", activeOrder: "ORD-1247" },
  { id: 5, name: "Table 05", seats: 2, zone: "Patio", status: "Cleaning", activeOrder: "Clearing" },
  { id: 12, name: "Table 12", seats: 4, zone: "Private Wing", status: "Occupied", activeOrder: "ORD-1248" },
  { id: 18, name: "Table 18", seats: 8, zone: "Family Area", status: "Occupied", activeOrder: "ORD-1246" },
  { id: 21, name: "Table 21", seats: 2, zone: "Bar", status: "Available", activeOrder: "None" },
];

const DEFAULT_RESERVATIONS = [
  {
    id: "RES-101",
    customerName: "Amina Kamau",
    phone: "+254 700 123 456",
    guests: 4,
    tableId: 3,
    tableName: "Table 03",
    date: "2026-07-15",
    time: "19:30",
    status: "Confirmed",
    notes: "Anniversary dinner, patio table preferred if possible",
  },
  {
    id: "RES-102",
    customerName: "David Otieno",
    phone: "+254 722 000 111",
    guests: 2,
    tableId: 1,
    tableName: "Table 01",
    date: "2026-07-15",
    time: "20:00",
    status: "Confirmed",
    notes: "No window preferred",
  },
];

const DEFAULT_NOTIFICATIONS = [
  {
    id: "notif-1",
    title: "New Customer Order",
    message: "ORD-1248 has been placed by Amina K. from Table 12",
    time: "2 min ago",
    read: false,
    type: "order",
  },
  {
    id: "notif-2",
    title: "Payment Received",
    message: "Payment of $24.65 received for Table 04 (ORD-1247)",
    time: "9 min ago",
    read: true,
    type: "payment",
  },
  {
    id: "notif-3",
    title: "Table Help Requested",
    message: "Table 05 requested assistance / clearing.",
    time: "15 min ago",
    read: false,
    type: "help",
  },
];

const DEFAULT_REVIEWS = [
  {
    id: "rev-1",
    customerName: "Amina K.",
    rating: 5,
    comment: "The Chicken Biryani was absolutely spectacular! Quick ordering directly from my phone.",
    time: "Just now",
  },
  {
    id: "rev-2",
    customerName: "M. Otieno",
    rating: 4,
    comment: "Excellent Tilapia and quick delivery. I love the QR system.",
    time: "2 hours ago",
  },
];

// Load helper
const load = (key, fallback) => {
  const data = localStorage.getItem(`tabletap_${key}`);
  if (data) return JSON.parse(data);
  localStorage.setItem(`tabletap_${key}`, JSON.stringify(fallback));
  return fallback;
};

// Save helper
const save = (key, data) => {
  localStorage.setItem(`tabletap_${key}`, JSON.stringify(data));
  broadcastStateChange();
};

export const getHotelState = () => {
  return {
    menu: load("menu", DEFAULT_MENU_ITEMS),
    orders: load("orders", DEFAULT_ORDERS),
    tables: load("tables", DEFAULT_TABLES),
    reservations: load("reservations", DEFAULT_RESERVATIONS),
    notifications: load("notifications", DEFAULT_NOTIFICATIONS),
    reviews: load("reviews", DEFAULT_REVIEWS),
  };
};

export const saveHotelState = (key, data) => {
  save(key, data);
};

// Interactive Operations
export const addOrder = (orderData) => {
  const orders = load("orders", DEFAULT_ORDERS);
  const newOrder = {
    id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
    time: "Just now",
    timestamp: Date.now(),
    status: "Pending",
    payment: orderData.paymentMethod === "Chapa" ? "Paid" : "Unpaid",
    ...orderData,
  };
  orders.unshift(newOrder);
  save("orders", orders);

  // Auto Occupy table
  const tables = load("tables", DEFAULT_TABLES);
  const updatedTables = tables.map((t) => {
    if (t.name.toLowerCase().includes(orderData.table.toLowerCase()) || t.id.toString() === orderData.table.toString()) {
      return { ...t, status: "Occupied", activeOrder: newOrder.id };
    }
    return t;
  });
  save("tables", updatedTables);

  // Add Notification
  const notifs = load("notifications", DEFAULT_NOTIFICATIONS);
  notifs.unshift({
    id: `notif-${Date.now()}`,
    title: "New Order Placed",
    message: `${newOrder.id} has been placed from Table ${orderData.table}`,
    time: "Just now",
    read: false,
    type: "order",
  });
  save("notifications", notifs);

  // Alert trigger
  toast.success(`Order ${newOrder.id} placed successfully!`);
  return newOrder;
};

export const updateOrderStatus = (orderId, newStatus) => {
  const orders = load("orders", DEFAULT_ORDERS);
  let statusChanged = false;
  let tableNo = "";

  const updatedOrders = orders.map((o) => {
    if (o.id === orderId) {
      statusChanged = o.status !== newStatus;
      tableNo = o.table;
      return { ...o, status: newStatus };
    }
    return o;
  });

  if (statusChanged) {
    save("orders", updatedOrders);

    // Update Table status accordingly if Completed or Cancelled
    if (newStatus === "Completed" || newStatus === "Cancelled") {
      const tables = load("tables", DEFAULT_TABLES);
      const updatedTables = tables.map((t) => {
        if (t.name.toLowerCase().includes(tableNo.toLowerCase()) || t.id.toString() === tableNo.toString()) {
          return { ...t, status: newStatus === "Completed" ? "Cleaning" : "Available", activeOrder: "None" };
        }
        return t;
      });
      save("tables", updatedTables);
    }

    // Add Notification
    const notifs = load("notifications", DEFAULT_NOTIFICATIONS);
    notifs.unshift({
      id: `notif-${Date.now()}`,
      title: `Order Update: ${orderId}`,
      message: `Order for ${tableNo} is now ${newStatus}.`,
      time: "Just now",
      read: false,
      type: "order_update",
    });
    save("notifications", notifs);
  }
};

export const updatePaymentStatus = (orderId, newStatus, newMethod = null) => {
  const orders = load("orders", DEFAULT_ORDERS);
  const updated = orders.map((o) => {
    if (o.id === orderId) {
      const updatedOrder = { ...o, payment: newStatus };
      if (newMethod) {
        updatedOrder.paymentMethod = newMethod;
      }
      return updatedOrder;
    }
    return o;
  });
  save("orders", updated);
};

export const addReservation = (resData) => {
  const reservations = load("reservations", DEFAULT_RESERVATIONS);
  const newRes = {
    id: `RES-${Math.floor(100 + Math.random() * 900)}`,
    status: "Confirmed",
    ...resData,
  };
  reservations.unshift(newRes);
  save("reservations", reservations);

  // Mark table as reserved
  const tables = load("tables", DEFAULT_TABLES);
  const updatedTables = tables.map((t) => {
    if (t.id.toString() === resData.tableId.toString()) {
      return { ...t, status: "Reserved", activeOrder: `${resData.time}` };
    }
    return t;
  });
  save("tables", updatedTables);

  toast.success("Reservation confirmed successfully!");
  return newRes;
};

export const deleteReservation = (resId) => {
  const reservations = load("reservations", DEFAULT_RESERVATIONS);
  const res = reservations.find((r) => r.id === resId);
  const filtered = reservations.filter((r) => r.id !== resId);
  save("reservations", filtered);

  if (res) {
    const tables = load("tables", DEFAULT_TABLES);
    const updatedTables = tables.map((t) => {
      if (t.id.toString() === res.tableId.toString()) {
        return { ...t, status: "Available", activeOrder: "None" };
      }
      return t;
    });
    save("tables", updatedTables);
  }
};

export const addReview = (reviewData) => {
  const reviews = load("reviews", DEFAULT_REVIEWS);
  const newReview = {
    id: `rev-${Date.now()}`,
    time: "Just now",
    ...reviewData,
  };
  reviews.unshift(newReview);
  save("reviews", reviews);
  return newReview;
};
