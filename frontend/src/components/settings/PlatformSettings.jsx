
import { useEffect, useState } from "react";
import { Save, RotateCcw, Globe } from "lucide-react";

import { updateSettings } from "../../services/settingsService";

const PlatformSettings = ({ settings, onUpdate }) => {
  const [formData, setFormData] = useState({
    currency: "INR",
    timezone: "Asia/Kolkata",
    dateFormat: "DD/MM/YYYY",
    language: "English",
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) {
      setFormData({
        currency: settings.currency || "INR",
        timezone: settings.timezone || "Asia/Kolkata",
        dateFormat: settings.dateFormat || "DD/MM/YYYY",
        language: settings.language || "English",
      });
    }
  }, [settings]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    setSaving(true);

    const updated = updateSettings("platform", formData);

    if (updated) {
      onUpdate?.(updated.platform);
      window.alert("Platform settings saved successfully.");
    } else {
      window.alert("Unable to save platform settings.");
    }

    setSaving(false);
  };

  const handleReset = () => {
    if (!settings) return;

    setFormData({
      currency: settings.currency || "INR",
      timezone: settings.timezone || "Asia/Kolkata",
      dateFormat: settings.dateFormat || "DD/MM/YYYY",
      language: settings.language || "English",
    });
  };

  return (
    <div className="settings-section">
      <div className="settings-section-header">
        <div className="settings-section-icon">
          <Globe size={21} />
        </div>

        <div>
          <h2>Platform Settings</h2>
          <p>Configure currency, timezone, date format and language.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="settings-form-grid">

          {/* Currency */}
          <div className="settings-form-group">
            <label htmlFor="currency">Currency</label>

            <select
              id="currency"
              name="currency"
              value={formData.currency}
              onChange={handleChange}
            >
              <option value="INR">INR - Indian Rupee (₹)</option>
              <option value="USD">USD - US Dollar ($)</option>
              <option value="EUR">EUR - Euro (€)</option>
              <option value="GBP">GBP - British Pound (£)</option>
            </select>
          </div>

          {/* Timezone */}
          <div className="settings-form-group">
            <label htmlFor="timezone">Timezone</label>

            <select
              id="timezone"
              name="timezone"
              value={formData.timezone}
              onChange={handleChange}
            >
              <option value="Asia/Kolkata">
                Asia/Kolkata (IST)
              </option>
              <option value="Asia/Dubai">
                Asia/Dubai (GST)
              </option>
              <option value="Asia/Singapore">
                Asia/Singapore (SGT)
              </option>
              <option value="Europe/London">
                Europe/London
              </option>
              <option value="America/New_York">
                America/New_York
              </option>
            </select>
          </div>

          {/* Date Format */}
          <div className="settings-form-group">
            <label htmlFor="dateFormat">Date Format</label>

            <select
              id="dateFormat"
              name="dateFormat"
              value={formData.dateFormat}
              onChange={handleChange}
            >
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
            </select>
          </div>

          {/* Language */}
          <div className="settings-form-group">
            <label htmlFor="language">Language</label>

            <select
              id="language"
              name="language"
              value={formData.language}
              onChange={handleChange}
            >
              <option value="English">English</option>
              <option value="Hindi">Hindi</option>
              <option value="Telugu">Telugu</option>
            </select>
          </div>

        </div>

        <div className="settings-form-actions">
          <button
            type="button"
            className="settings-secondary-btn"
            onClick={handleReset}
          >
            <RotateCcw size={16} />
            Reset
          </button>

          <button
            type="submit"
            className="settings-primary-btn"
            disabled={saving}
          >
            <Save size={16} />
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default PlatformSettings;
