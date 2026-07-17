import { useState } from "react";
import { FiSave, FiSliders, FiBell, FiLock } from "react-icons/fi";
import toast from "react-hot-toast";

function Settings() {
  const [hotelConfig, setHotelConfig] = useState({
    name: "Avenue Grand Hotel",
    tagline: "Experience Premium Dining",
    taxRate: 16.0,
    serviceCharge: 5.0,
    mpesaTill: "4298103",
    allowQrOrdering: true,
    autoApproveGuests: false,
  });

  const handleInputChange = (field, value) => {
    setHotelConfig((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = (event) => {
    event.preventDefault();
    toast.success("Settings saved successfully!");
  };

  return (
    <main className="dashboard-content management-page">
      <section className="page-heading">
        <div>
          <p className="eyebrow">Administration</p>
          <h1>Hotel Configuration & Preferences</h1>
        </div>
      </section>

      <div style={{ display: "grid", gridTemplateColumns: "250px 1fr", gap: "32px", marginTop: "24px" }} className="settings-grid">
        <aside style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <button className="category-tab active" style={{ justifyContent: "flex-start", gap: "10px", width: "100%", textAlign: "left" }}>
            <FiSliders /> General Setup
          </button>
          <button className="category-tab" style={{ justifyContent: "flex-start", gap: "10px", width: "100%", textAlign: "left" }} onClick={() => toast.error("Notification alerts are pre-configured")}>
            <FiBell /> Alerts & Staff
          </button>
          <button className="category-tab" style={{ justifyContent: "flex-start", gap: "10px", width: "100%", textAlign: "left" }} onClick={() => toast.error("Permissions can only be updated by the Owner")}>
            <FiLock /> Security Roles
          </button>
        </aside>

        <section className="panel" style={{ padding: "32px" }}>
          <form onSubmit={handleSave} className="auth-form">
            <h2 style={{ fontSize: "20px", fontWeight: "700", color: "var(--text)", marginBottom: "8px" }}>General Setup</h2>
            <p style={{ color: "var(--muted)", fontSize: "14px", marginBottom: "24px" }}>Configure your hotel name, tax rates, payment options, and QR behavior.</p>

            <div className="form-grid">
              <div className="field">
                <label>Hotel Brand Name</label>
                <div className="input-shell">
                  <input
                    value={hotelConfig.name}
                    onChange={(e) => handleInputChange("name", e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="field">
                <label>Restaurant Tagline</label>
                <div className="input-shell">
                  <input
                    value={hotelConfig.tagline}
                    onChange={(e) => handleInputChange("tagline", e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="form-grid" style={{ marginTop: "16px" }}>
              <div className="field">
                <label>Tax Rate (VAT %)</label>
                <div className="input-shell">
                  <input
                    type="number"
                    step="0.1"
                    value={hotelConfig.taxRate}
                    onChange={(e) => handleInputChange("taxRate", parseFloat(e.target.value))}
                    required
                  />
                </div>
              </div>

              <div className="field">
                <label>Service Charge (%)</label>
                <div className="input-shell">
                  <input
                    type="number"
                    step="0.1"
                    value={hotelConfig.serviceCharge}
                    onChange={(e) => handleInputChange("serviceCharge", parseFloat(e.target.value))}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="form-grid" style={{ marginTop: "16px" }}>
              <div className="field">
                <label>M-Pesa Buy Goods Till No.</label>
                <div className="input-shell">
                  <input
                    value={hotelConfig.mpesaTill}
                    onChange={(e) => handleInputChange("mpesaTill", e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>

            <div style={{ marginTop: "24px", display: "flex", flexDirection: "column", gap: "12px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "14px", fontWeight: "600", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={hotelConfig.allowQrOrdering}
                  onChange={(e) => handleInputChange("allowQrOrdering", e.target.checked)}
                  style={{ width: "16px", height: "16px" }}
                />
                Enable Customer QR Self-Ordering
              </label>

              <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "14px", fontWeight: "600", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={hotelConfig.autoApproveGuests}
                  onChange={(e) => handleInputChange("autoApproveGuests", e.target.checked)}
                  style={{ width: "16px", height: "16px" }}
                />
                Auto-approve Table Guests (No staff required)
              </label>
            </div>

            <div style={{ marginTop: "32px", display: "flex", justifyContent: "flex-end" }}>
              <button className="primary-button" type="submit" style={{ display: "flex", alignItems: "center", gap: "8px", padding: "0 24px" }}>
                <FiSave /> Save Changes
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}

export default Settings;
