import { useMemo, useState } from "react";
import { FiEdit3, FiPlus, FiSearch, FiToggleLeft, FiToggleRight, FiTrash2, FiSave, FiX } from "react-icons/fi";
import { MdRestaurantMenu } from "react-icons/md";
import toast from "react-hot-toast";
import { useHotelState } from "../../hooks/useHotelState";

function Menu() {
  const { menu, updateMenu } = useHotelState();
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  
  // Create / Edit state
  const [editingItem, setEditingItem] = useState(null);
  const [newItem, setNewItem] = useState({
    name: "",
    category: "Mains",
    price: "",
    prepTime: "",
    description: "",
  });

  const categories = useMemo(() => {
    const cats = new Set(["All", "Breakfast", "Mains", "Grill", "Drinks", "Desserts"]);
    menu.forEach((item) => {
      if (item.category) cats.add(item.category);
    });
    return Array.from(cats);
  }, [menu]);

  const filteredItems = useMemo(() => {
    return menu.filter((item) => {
      const matchesCategory = selectedCategory === "All" || item.category === selectedCategory;
      const matchesSearch = `${item.name} ${item.description}`.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [menu, selectedCategory, searchTerm]);

  const visibleCount = menu.filter((item) => item.status === "Available").length;
  const hiddenCount = menu.length - visibleCount;

  const updateNewItem = (event) => {
    const { name, value } = event.target;
    setNewItem((currentItem) => ({ ...currentItem, [name]: value }));
  };

  const addMenuItem = (event) => {
    event.preventDefault();

    const item = {
      id: `menu-${Date.now()}`,
      name: newItem.name,
      category: newItem.category,
      price: Number(newItem.price),
      status: "Available",
      prepTime: newItem.prepTime || "15 min",
      ordersToday: 0,
      description: newItem.description,
    };

    updateMenu([item, ...menu]);
    setNewItem({ name: "", category: "Mains", price: "", prepTime: "", description: "" });
    toast.success(`${item.name} added to menu`);
  };

  const toggleAvailability = (itemId) => {
    const updated = menu.map((item) =>
      item.id === itemId
        ? { ...item, status: item.status === "Available" ? "Hidden" : "Available" }
        : item
    );
    updateMenu(updated);
    toast.success("Availability toggled");
  };

  const removeItem = (itemId) => {
    const updated = menu.filter((item) => item.id !== itemId);
    updateMenu(updated);
    toast.success("Food item removed");
  };

  const startEdit = (item) => {
    setEditingItem(item);
  };

  const handleEditChange = (field, value) => {
    setEditingItem((prev) => ({ ...prev, [field]: value }));
  };

  const saveEdit = (event) => {
    event.preventDefault();
    const updated = menu.map((item) => (item.id === editingItem.id ? editingItem : item));
    updateMenu(updated);
    setEditingItem(null);
    toast.success("Food item updated successfully");
  };

  return (
    <main className="dashboard-content management-page">
      <section className="page-heading">
        <div>
          <p className="eyebrow">Menu Management</p>
          <h1>Food items, categories, and availability</h1>
        </div>
        <button className="secondary-button" type="button" onClick={() => {
          // Reset default menu
          localStorage.removeItem("tabletap_menu");
          window.dispatchEvent(new Event("hotel-state-update"));
          toast.success("Menu reset to defaults");
        }}>
          Reset Defaults
        </button>
      </section>

      <section className="summary-grid compact-summary">
        <article className="metric-card">
          <div className="metric-icon"><MdRestaurantMenu /></div>
          <div><span>Total Items</span><strong>{menu.length}</strong><small>Across all categories</small></div>
        </article>
        <article className="metric-card">
          <div className="metric-icon"><FiToggleRight /></div>
          <div><span>Available</span><strong>{visibleCount}</strong><small>Visible to customers</small></div>
        </article>
        <article className="metric-card">
          <div className="metric-icon"><FiToggleLeft /></div>
          <div><span>Hidden</span><strong>{hiddenCount}</strong><small>Not orderable now</small></div>
        </article>
        <article className="metric-card">
          <div className="metric-icon"><FiPlus /></div>
          <div><span>Categories</span><strong>{categories.length - 1}</strong><small>Menu groupings</small></div>
        </article>
      </section>

      <section className="management-grid">
        <div className="panel panel-large">
          <div className="panel-header">
            <div>
              <h2>Food Items</h2>
              <span>Manage what customers can order</span>
            </div>
          </div>

          <div className="management-toolbar">
            <div className="customer-search">
              <FiSearch />
              <input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search menu items..." />
            </div>
            <div className="category-tabs">
              {categories.map((category) => (
                <button
                  className={category === selectedCategory ? "category-tab active" : "category-tab"}
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          <div className="admin-card-grid">
            {filteredItems.map((item) => (
              <article className="admin-item-card" key={item.id}>
                <div className="admin-item-top">
                  <span>{item.category}</span>
                  <em className={item.status === "Available" ? "status-pill success" : "status-pill muted"}>{item.status}</em>
                </div>
                <h3>{item.name}</h3>
                <p>{item.description}</p>
                <div className="admin-item-meta">
                  <strong>${item.price.toFixed(2)}</strong>
                  <span>{item.prepTime}</span>
                  <span>{item.ordersToday} orders today</span>
                </div>
                <div className="admin-actions">
                  <button type="button" onClick={() => toggleAvailability(item.id)}>
                    {item.status === "Available" ? <FiToggleRight /> : <FiToggleLeft />} Toggle
                  </button>
                  <button type="button" onClick={() => startEdit(item)}><FiEdit3 /> Edit</button>
                  <button className="danger-action" type="button" onClick={() => removeItem(item.id)}><FiTrash2 /> Remove</button>
                </div>
              </article>
            ))}
          </div>
        </div>

        <aside className="panel form-panel">
          {editingItem ? (
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div className="panel-header">
                <div>
                  <h2 style={{ display: "flex", alignItems: "center", gap: "8px" }}><FiEdit3 /> Edit Item</h2>
                  <span>Modify menu item fields</span>
                </div>
              </div>
              <form className="order-form" onSubmit={saveEdit}>
                <label className="field">
                  <span>Food Name</span>
                  <div className="input-shell">
                    <MdRestaurantMenu />
                    <input value={editingItem.name} onChange={(e) => handleEditChange("name", e.target.value)} required />
                  </div>
                </label>
                <label className="field">
                  <span>Category</span>
                  <select value={editingItem.category} onChange={(e) => handleEditChange("category", e.target.value)}>
                    {categories.filter((category) => category !== "All").map((category) => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Price</span>
                  <div className="input-shell">
                    <span>$</span>
                    <input type="number" min="0" step="0.01" value={editingItem.price} onChange={(e) => handleEditChange("price", parseFloat(e.target.value) || 0)} required />
                  </div>
                </label>
                <label className="field">
                  <span>Preparation Time</span>
                  <div className="input-shell">
                    <input value={editingItem.prepTime} onChange={(e) => handleEditChange("prepTime", e.target.value)} />
                  </div>
                </label>
                <label className="field">
                  <span>Description</span>
                  <textarea value={editingItem.description} onChange={(e) => handleEditChange("description", e.target.value)} required />
                </label>
                <div style={{ display: "flex", gap: "10px", marginTop: "12px" }}>
                  <button className="secondary-button" type="button" style={{ flex: 1 }} onClick={() => setEditingItem(null)}><FiX /> Cancel</button>
                  <button className="primary-button" type="submit" style={{ flex: 2 }}><FiSave /> Save</button>
                </div>
              </form>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div className="panel-header">
                <div>
                  <h2>Add Food</h2>
                  <span>Create a customer-orderable item</span>
                </div>
              </div>
              <form className="order-form" onSubmit={addMenuItem}>
                <label className="field">
                  <span>Food Name</span>
                  <div className="input-shell">
                    <MdRestaurantMenu />
                    <input name="name" value={newItem.name} onChange={updateNewItem} placeholder="Pasta Alfredo" required />
                  </div>
                </label>
                <label className="field">
                  <span>Category</span>
                  <select name="category" value={newItem.category} onChange={updateNewItem}>
                    {categories.filter((category) => category !== "All").map((category) => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Price</span>
                  <div className="input-shell">
                    <span>$</span>
                    <input name="price" type="number" min="0" step="0.01" value={newItem.price} onChange={updateNewItem} placeholder="12.50" required />
                  </div>
                </label>
                <label className="field">
                  <span>Preparation Time</span>
                  <div className="input-shell">
                    <input name="prepTime" value={newItem.prepTime} onChange={updateNewItem} placeholder="18 min" />
                  </div>
                </label>
                <label className="field">
                  <span>Description</span>
                  <textarea name="description" value={newItem.description} onChange={updateNewItem} placeholder="Short menu description" required />
                </label>
                <button className="primary-button" type="submit">Add Food Item</button>
              </form>
            </div>
          )}
        </aside>
      </section>
    </main>
  );
}

export default Menu;
