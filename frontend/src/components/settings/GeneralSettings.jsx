
import { useEffect, useState } from "react";
import { Save, RotateCcw, Building2 } from "lucide-react";

import { updateSettings } from "../../services/settingsService";

const GeneralSettings = ({ settings, onUpdate }) => {
  const [formData, setFormData] = useState({
    platformName: "",
    supportEmail: "",
    supportPhone: "",
    platformDescription: "",
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) {
      setFormData({
        platformName: settings.platformName || "",
        supportEmail: settings.supportEmail || "",
        supportPhone: settings.supportPhone || "",
        platformDescription: settings.platformDescription || "",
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

    if (!formData.platformName.trim()) {
      window.alert("Platform name is required.");
      return;
    }

    if (!formData.supportEmail.trim()) {
      window.alert("Support email is required.");
      return;
    }

    setSaving(true);

    const updated = updateSettings("general", formData);

    if (updated) {
      onUpdate?.(updated.general);
      window.alert("General settings saved successfully.");
    } else {
      window.alert("Unable to save general settings.");
    }

    setSaving(false);
  };

  const handleReset = () => {
    if (!settings) return;

    setFormData({
      platformName: settings.platformName || "",
      supportEmail: settings.supportEmail || "",
      supportPhone: settings.supportPhone || "",
      platformDescription: settings.platformDescription || "",
    });
  };

  return (
    <div className="settings-section">
      <div className="settings-section-header">
        <div className="settings-section-icon">
          <Building2 size={21} />
        </div>

        <div>
          <h2>General Settings</h2>
          <p>Manage your platform's basic information.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="settings-form-grid">

          <div className="settings-form-group">
            <label htmlFor="platformName">Platform Name</label>
            <input
              id="platformName"
              type="text"
              name="platformName"
              value={formData.platformName}
              onChange={handleChange}
              placeholder="Enter platform name"
              required
            />
          </div>

          <div className="settings-form-group">
            <label htmlFor="supportEmail">Support Email</label>
            <input
              id="supportEmail"
              type="email"
              name="supportEmail"
              value={formData.supportEmail}
              onChange={handleChange}
              placeholder="Enter support email"
              required
            />
          </div>

          <div className="settings-form-group">
            <label htmlFor="supportPhone">Support Phone</label>
            <input
              id="supportPhone"
              type="tel"
              name="supportPhone"
              value={formData.supportPhone}
              onChange={handleChange}
              placeholder="Enter support phone"
            />
          </div>

          <div className="settings-form-group full-width">
            <label htmlFor="platformDescription">
              Platform Description
            </label>
            <textarea
              id="platformDescription"
              name="platformDescription"
              value={formData.platformDescription}
              onChange={handleChange}
              placeholder="Enter platform description"
              rows={4}
            />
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

export default GeneralSettings;
