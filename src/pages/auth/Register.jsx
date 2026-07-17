import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiLock, FiMail, FiUser, FiPhone, FiEye, FiEyeOff } from "react-icons/fi";
import { MdRestaurantMenu } from "react-icons/md";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

function Register() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState({
    ownerName: "",
    restaurantName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    agreeTerms: false,
  });

  const handleChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const calculatePasswordStrength = (pass) => {
    if (!pass) return { score: 0, label: "Empty", color: "bg-gray-200" };
    let score = 0;
    if (pass.length >= 6) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;

    if (score <= 1) return { score, label: "Weak", color: "#ef4444" };
    if (score <= 3) return { score, label: "Fair", color: "#f59e0b" };
    return { score, label: "Strong", color: "var(--success)" };
  };

  const strength = calculatePasswordStrength(formData.password);

  const handleSubmit = (event) => {
    event.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    if (formData.password.length < 6) {
      toast.error("Password must be at least 6 characters long");
      return;
    }

    if (!formData.agreeTerms) {
      toast.error("Please agree to the Terms and Conditions");
      return;
    }

    toast.success(`Account created for ${formData.restaurantName}! Welcome!`);
    navigate("/dashboard");
  };

  return (
    <main className="auth-page auth-page-wide">
      <motion.section
        className="auth-card register-card"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        <div className="auth-brand">
          <span className="brand-mark">
            <MdRestaurantMenu />
          </span>
          <div>
            <strong>TableTap Admin</strong>
            <small>QR ordering management</small>
          </div>
        </div>

        <div className="auth-heading">
          <p>Get Started</p>
          <h1>Register your restaurant and launch QR menus.</h1>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label className="field">
              <span>Full Name (Owner/Manager)</span>
              <div className="input-shell">
                <FiUser />
                <input
                  type="text"
                  placeholder="John Doe"
                  value={formData.ownerName}
                  onChange={(e) => handleChange("ownerName", e.target.value)}
                  required
                />
              </div>
            </label>

            <label className="field">
              <span>Restaurant Name</span>
              <div className="input-shell">
                <MdRestaurantMenu />
                <input
                  type="text"
                  placeholder="Grande Bistro"
                  value={formData.restaurantName}
                  onChange={(e) => handleChange("restaurantName", e.target.value)}
                  required
                />
              </div>
            </label>
          </div>

          <div className="form-grid">
            <label className="field">
              <span>Business Email</span>
              <div className="input-shell">
                <FiMail />
                <input
                  type="email"
                  placeholder="contact@restaurant.com"
                  value={formData.email}
                  onChange={(e) => handleChange("email", e.target.value)}
                  required
                />
              </div>
            </label>

            <label className="field">
              <span>Business Phone</span>
              <div className="input-shell">
                <FiPhone />
                <input
                  type="tel"
                  placeholder="+1 (555) 000-0000"
                  value={formData.phone}
                  onChange={(e) => handleChange("phone", e.target.value)}
                  required
                />
              </div>
            </label>
          </div>

          <div className="form-grid">
            <label className="field">
              <span>Password</span>
              <div className="input-shell">
                <FiLock />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Minimum 6 characters"
                  value={formData.password}
                  onChange={(e) => handleChange("password", e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{ background: "transparent", border: 0, padding: 4, display: "flex", alignItems: "center", color: "var(--muted)" }}
                >
                  {showPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                </button>
              </div>
              {formData.password && (
                <div style={{ marginTop: 2, display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ flex: 1, height: 4, background: "var(--border)", borderRadius: 2, overflow: "hidden" }}>
                    <div
                      style={{
                        height: "100%",
                        width: `${(strength.score / 4) * 100}%`,
                        backgroundColor: strength.color,
                        transition: "all 0.3s ease",
                      }}
                    />
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 600, color: "var(--muted)" }}>
                    Strength: <span style={{ color: strength.color }}>{strength.label}</span>
                  </span>
                </div>
              )}
            </label>

            <label className="field">
              <span>Confirm Password</span>
              <div className="input-shell">
                <FiLock />
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Repeat your password"
                  value={formData.confirmPassword}
                  onChange={(e) => handleChange("confirmPassword", e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  style={{ background: "transparent", border: 0, padding: 4, display: "flex", alignItems: "center", color: "var(--muted)" }}
                >
                  {showConfirmPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                </button>
              </div>
            </label>
          </div>

          <div className="form-row" style={{ marginTop: 8 }}>
            <label className="check-row" style={{ cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={formData.agreeTerms}
                onChange={(e) => handleChange("agreeTerms", e.target.checked)}
                style={{ width: 16, height: 16 }}
                required
              />
              <span style={{ fontSize: 13 }}>
                I agree to the <a href="#terms" onClick={(e) => { e.preventDefault(); toast.success("Terms & Conditions viewed"); }}>Terms of Service</a> and <a href="#privacy" onClick={(e) => { e.preventDefault(); toast.success("Privacy Policy viewed"); }}>Privacy Policy</a>
              </span>
            </label>
          </div>

          <button className="primary-button" type="submit" style={{ marginTop: 12 }}>
            Register Restaurant Account
          </button>
        </form>

        <p className="auth-switch">
          Already registered? <Link to="/">Log in here</Link>
        </p>
      </motion.section>
    </main>
  );
}

export default Register;
