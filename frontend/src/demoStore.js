const STORAGE_KEY = "restaurantos.demo.v1";

const initialData = {
  restaurants: [
    {
      id: "restaurant-1",
      name: "Olive & Oak",
      email: "hello@olive-oak.example",
      phone: "+91 98765 01234",
      address: "12 Residency Road",
      city: "Bengaluru",
      description: "Modern dining with seasonal menus.",
      status: "active",
    },
  ],
  branches: [
    {
      id: "branch-1",
      restaurantId: "restaurant-1",
      restaurantName: "Olive & Oak",
      name: "Olive & Oak - Indiranagar",
      phone: "+91 98765 01235",
      address: "44 100 Feet Road",
      city: "Bengaluru",
      status: "active",
    },
  ],
  subadmins: [
    {
      id: "subadmin-1",
      name: "Aarav Sharma",
      email: "aarav@example.com",
      phone: "+91 98765 01236",
      restaurantId: "restaurant-1",
      restaurantName: "Olive & Oak",
      branchId: "branch-1",
      branchName: "Olive & Oak - Indiranagar",
      status: "active",
    },
  ],
};

function readStoredData() {
  const savedData = localStorage.getItem(STORAGE_KEY);
  if (savedData === null) return {};

  const data = JSON.parse(savedData);
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Saved demo data is invalid. Clear this site's browser data and reload.");
  }

  return data;
}

export function getDemoData(collection) {
  if (!Object.prototype.hasOwnProperty.call(initialData, collection)) {
    throw new Error(`Unknown demo data collection: ${collection}`);
  }

  const data = readStoredData();
  const records = data[collection];
  if (records === undefined) {
    return initialData[collection].map((item) => ({ ...item }));
  }

  if (!Array.isArray(records)) {
    throw new Error(`Saved ${collection} demo data is invalid.`);
  }

  return records;
}

export function saveDemoData(collection, records) {
  saveDemoCollections({ [collection]: records });
}

export function saveDemoCollections(collections) {
  for (const [collection, records] of Object.entries(collections)) {
    if (
      !Object.prototype.hasOwnProperty.call(initialData, collection) ||
      !Array.isArray(records)
    ) {
      throw new Error(`Unable to save demo data for ${collection}.`);
    }
  }

  const data = readStoredData();
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      ...data,
      ...collections,
    })
  );
}

export function createDemoId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
