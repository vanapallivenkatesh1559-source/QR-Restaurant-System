
import { useEffect, useState } from "react";
import { Settings, RotateCcw } from "lucide-react";

import SettingsSidebar from "../../../components/settings/SettingsSidebar";
import GeneralSettings from "../../../components/settings/GeneralSettings";
import PlatformSettings from "../../../components/settings/PlatformSettings";
import SecuritySettings from "../../../components/settings/SecuritySettings";

import {
  getSettings,
  resetSettings,
} from "../../../services/settingsService";

import "../../../styles/SystemSettings.css";

const SystemSettings = () => {
  const [settings, setSettings] = useState(null);
  const [activeTab, setActiveTab] = useState("general");

  useEffect(() => {
    const data = getSettings();
    setSettings(data);
  }, []);

  const handleUpdate = (updatedSettings) => {
    setSettings((prev) => ({
      ...prev,
      ...updatedSettings,
    }));
  };

  const handleResetAll = () => {
    const confirmed = window.confirm(
      "Are you sure you want to reset all system settings to their default values?"
    );

    if (!confirmed) return;

    const updated = resetSettings();

    if (updated) {
      setSettings(updated);
      setActiveTab("general");
      window.alert("All system settings have been reset.");
    } else {
      window.alert("Unable to reset system settings.");
    }
  };

  if (!settings) {
    return <div className="settings-loading">Loading settings...</div>;
  }

  return (
    <div className="system-settings-page">

      {/* Page Header */}
      <div className="system-settings-header">
        <div className="system-settings-title">
          <div className="system-settings-title-icon">
            <Settings size={24} />
          </div>

          <div>
            <h1>System Settings</h1>
            <p>
              Configure and manage your RestaurantOS platform.
            </p>
          </div>
        </div>

        <button
          type="button"
          className="settings-reset-all-btn"
          onClick={handleResetAll}
        >
          <RotateCcw size={16} />
          Reset All Settings
        </button>
      </div>

      {/* Settings Content */}
      <div className="system-settings-layout">

        <SettingsSidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        />

        <div className="system-settings-content">

          {activeTab === "general" && (
            <GeneralSettings
              settings={settings.general}
              onUpdate={(data) =>
                handleUpdate({ general: data })
              }
            />
          )}

          {activeTab === "platform" && (
            <PlatformSettings
              settings={settings.platform}
              onUpdate={(data) =>
                handleUpdate({ platform: data })
              }
            />
          )}

          {activeTab === "security" && (
            <SecuritySettings
              settings={settings.security}
              onUpdate={(data) =>
                handleUpdate({ security: data })
              }
            />
          )}

        </div>
      </div>
    </div>
  );
};

export default SystemSettings;
