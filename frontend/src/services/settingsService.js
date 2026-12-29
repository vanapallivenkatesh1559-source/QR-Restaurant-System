
const STORAGE_KEY = "qr_restaurant_system_settings";

const defaultSettings = {
  general: {
    platformName: "RestaurantOS",
    supportEmail: "support@restaurantos.com",
    supportPhone: "+91 9876543210",
    platformDescription: "QR Restaurant Management Platform",
  },

  platform: {
    currency: "INR",
    timezone: "Asia/Kolkata",
    dateFormat: "DD/MM/YYYY",
    language: "English",
  },

  security: {
    passwordMinLength: 8,
    requireUppercase: true,
    requireNumber: true,
    requireSpecialCharacter: true,
    sessionTimeout: 30,
  },
};

const getSection = (value) =>
  value && typeof value === "object" && !Array.isArray(value)
    ? value
    : {};

const getString = (value, fallback) =>
  typeof value === "string" ? value : fallback;

const getNumber = (value, fallback) =>
  typeof value === "number" && Number.isFinite(value)
    ? value
    : fallback;

const getBoolean = (value, fallback) =>
  typeof value === "boolean" ? value : fallback;

const normalizeSettings = (value) => {
  const settings = getSection(value);
  const general = getSection(settings.general);
  const platform = getSection(settings.platform);
  const security = getSection(settings.security);

  return {
    general: {
      platformName: getString(
        general.platformName,
        defaultSettings.general.platformName
      ),
      supportEmail: getString(
        general.supportEmail,
        defaultSettings.general.supportEmail
      ),
      supportPhone: getString(
        general.supportPhone,
        defaultSettings.general.supportPhone
      ),
      platformDescription: getString(
        general.platformDescription,
        defaultSettings.general.platformDescription
      ),
    },
    platform: {
      currency: getString(
        platform.currency,
        defaultSettings.platform.currency
      ),
      timezone: getString(
        platform.timezone,
        defaultSettings.platform.timezone
      ),
      dateFormat: getString(
        platform.dateFormat,
        defaultSettings.platform.dateFormat
      ),
      language: getString(
        platform.language,
        defaultSettings.platform.language
      ),
    },
    security: {
      passwordMinLength: getNumber(
        security.passwordMinLength,
        defaultSettings.security.passwordMinLength
      ),
      requireUppercase: getBoolean(
        security.requireUppercase,
        defaultSettings.security.requireUppercase
      ),
      requireNumber: getBoolean(
        security.requireNumber,
        defaultSettings.security.requireNumber
      ),
      requireSpecialCharacter: getBoolean(
        security.requireSpecialCharacter,
        defaultSettings.security.requireSpecialCharacter
      ),
      sessionTimeout: getNumber(
        security.sessionTimeout,
        defaultSettings.security.sessionTimeout
      ),
    },
  };
};

// Get settings
export const getSettings = () => {
  try {
    const storedSettings = localStorage.getItem(STORAGE_KEY);

    if (!storedSettings) {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(defaultSettings)
      );

      return defaultSettings;
    }

    const parsedSettings = JSON.parse(storedSettings);

    return normalizeSettings(parsedSettings);
  } catch (error) {
    console.error("Error loading settings:", error);
    return defaultSettings;
  }
};

// Update a settings section
export const updateSettings = (section, updatedData) => {
  try {
    if (!["general", "platform", "security"].includes(section)) {
      throw new Error("Invalid settings section");
    }

    const currentSettings = getSettings();

    const updatedSettings = {
      ...currentSettings,
      [section]: {
        ...currentSettings[section],
        ...updatedData,
      },
    };

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(updatedSettings)
    );

    return updatedSettings;
  } catch (error) {
    console.error("Error updating settings:", error);
    return null;
  }
};

// Reset settings
export const resetSettings = () => {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(defaultSettings)
    );

    return defaultSettings;
  } catch (error) {
    console.error("Error resetting settings:", error);
    return null;
  }
};
