
import {
  Building2,
  Globe,
  ShieldCheck,
} from "lucide-react";

const settingsTabs = [
  {
    id: "general",
    label: "General Settings",
    description: "Platform information",
    icon: Building2,
  },
  {
    id: "platform",
    label: "Platform Settings",
    description: "Currency and preferences",
    icon: Globe,
  },
  {
    id: "security",
    label: "Security Settings",
    description: "Password and session",
    icon: ShieldCheck,
  },
];

const SettingsSidebar = ({ activeTab, setActiveTab }) => {
  return (
    <div className="settings-sidebar">
      <div className="settings-sidebar-heading">
        <h3>Settings</h3>
        <p>Manage your platform configuration</p>
      </div>

      <div className="settings-sidebar-menu">
        {settingsTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              className={`settings-sidebar-item ${
                isActive ? "active" : ""
              }`}
              onClick={() => setActiveTab(tab.id)}
              aria-current={isActive ? "page" : undefined}
            >
              <div className="settings-sidebar-icon">
                <Icon size={19} />
              </div>

              <div className="settings-sidebar-text">
                <span>{tab.label}</span>
                <small>{tab.description}</small>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default SettingsSidebar;
