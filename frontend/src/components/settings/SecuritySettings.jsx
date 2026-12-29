
import { useEffect, useState } from "react";
import { Save, RotateCcw, ShieldCheck } from "lucide-react";

import { updateSettings } from "../../services/settingsService";

const SecuritySettings = ({ settings, onUpdate }) => {
  const [formData, setFormData] = useState({
    passwordMinLength: 8,
    requireUppercase: true,
    requireNumber: true,
    requireSpecialCharacter: true,
    sessionTimeout: 30,
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) {
      setFormData({
        passwordMinLength: settings.passwordMinLength ?? 8,
        requireUppercase: settings.requireUppercase ?? true,
        requireNumber: settings.requireNumber ?? true,
        requireSpecialCharacter: settings.requireSpecialCharacter ?? true,
        sessionTimeout: settings.sessionTimeout ?? 30,
      });
    }
  }, [settings]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : Number(value),
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (formData.passwordMinLength < 6 || formData.passwordMinLength > 32) {
      window.alert("Password length must be between 6 and 32 characters.");
      return;
    }

    if (formData.sessionTimeout < 5 || formData.sessionTimeout > 480) {
      window.alert("Session timeout must be between 5 and 480 minutes.");
      return;
    }

    setSaving(true);

    const updated = updateSettings("security", formData);

    if (updated) {
      onUpdate?.(updated.security);
      window.alert("Security settings saved successfully.");
    } else {
      window.alert("Unable to save security settings.");
    }

    setSaving(false);
  };

  const handleReset = () => {
    if (!settings) return;

    setFormData({
      passwordMinLength: settings.passwordMinLength ?? 8,
      requireUppercase: settings.requireUppercase ?? true,
      requireNumber: settings.requireNumber ?? true,
      requireSpecialCharacter: settings.requireSpecialCharacter ?? true,
      sessionTimeout: settings.sessionTimeout ?? 30,
    });
  };

  return (
    <div className="settings-section">
      <div className="settings-section-header">
        <div className="settings-section-icon">
          <ShieldCheck size={21} />
        </div>

        <div>
          <h2>Security Settings</h2>
          <p>Configure password requirements and session preferences.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="settings-form-grid">

          {/* Minimum Password Length */}
          <div className="settings-form-group">
            <label htmlFor="passwordMinLength">
              Minimum Password Length
            </label>

            <input
              id="passwordMinLength"
              type="number"
              name="passwordMinLength"
              min="6"
              max="32"
              value={formData.passwordMinLength}
              onChange={handleChange}
            />
          </div>

          {/* Session Timeout */}
          <div className="settings-form-group">
            <label htmlFor="sessionTimeout">
              Session Timeout (Minutes)
            </label>

            <input
              id="sessionTimeout"
              type="number"
              name="sessionTimeout"
              min="5"
              max="480"
              value={formData.sessionTimeout}
              onChange={handleChange}
            />
          </div>

          {/* Password Rules */}
          <div className="settings-form-group full-width">
            <label>Password Requirements</label>

            <div className="settings-security-options">

              <label className="settings-checkbox">
                <input
                  type="checkbox"
                  name="requireUppercase"
                  checked={formData.requireUppercase}
                  onChange={handleChange}
                />
                <span>Require uppercase letters</span>
              </label>

              <label className="settings-checkbox">
                <input
                  type="checkbox"
                  name="requireNumber"
                  checked={formData.requireNumber}
                  onChange={handleChange}
                />
                <span>Require at least one number</span>
              </label>

              <label className="settings-checkbox">
                <input
                  type="checkbox"
                  name="requireSpecialCharacter"
                  checked={formData.requireSpecialCharacter}
                  onChange={handleChange}
                />
                <span>Require special characters</span>
              </label>

            </div>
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

export default SecuritySettings;
