import { useState, useEffect } from "react";
import { getHotelState, saveHotelState } from "../lib/state";

export function useHotelState() {
  const [state, setState] = useState(() => getHotelState());

  useEffect(() => {
    const handleUpdate = () => {
      setState(getHotelState());
    };

    window.addEventListener("hotel-state-update", handleUpdate);
    window.addEventListener("storage", handleUpdate); // Sync across tabs/iframe

    return () => {
      window.removeEventListener("hotel-state-update", handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, []);

  const updateSection = (section, data) => {
    saveHotelState(section, data);
  };

  return {
    menu: state.menu,
    orders: state.orders,
    tables: state.tables,
    reservations: state.reservations,
    notifications: state.notifications,
    reviews: state.reviews,
    updateMenu: (newMenu) => updateSection("menu", newMenu),
    updateOrders: (newOrders) => updateSection("orders", newOrders),
    updateTables: (newTables) => updateSection("tables", newTables),
    updateReservations: (newReservations) => updateSection("reservations", newReservations),
    updateNotifications: (newNotifications) => updateSection("notifications", newNotifications),
    updateReviews: (newReviews) => updateSection("reviews", newReviews),
  };
}
