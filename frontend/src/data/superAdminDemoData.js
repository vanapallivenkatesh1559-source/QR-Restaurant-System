
export const demoRestaurants = [
  {
    id: "RES001",
    name: "Olive & Oak",
    branches: 3,
    status: "Active",
    location: "Hyderabad",
  },
  {
    id: "RES002",
    name: "Copper & Thyme",
    branches: 2,
    status: "Active",
    location: "Bengaluru",
  },
  {
    id: "RES003",
    name: "Saffron Table",
    branches: 1,
    status: "Inactive",
    location: "Chennai",
  },
];

export const demoBranches = [
  {
    id: "BR001",
    name: "Madhapur",
    restaurant: "Olive & Oak",
    status: "Active",
  },
  {
    id: "BR002",
    name: "Gachibowli",
    restaurant: "Olive & Oak",
    status: "Active",
  },
  {
    id: "BR003",
    name: "Banjara Hills",
    restaurant: "Copper & Thyme",
    status: "Active",
  },
];

export const demoFoodCategories = [
  { id: "CAT001", name: "Starters", items: 12, status: "Active" },
  { id: "CAT002", name: "Main Course", items: 18, status: "Active" },
  { id: "CAT003", name: "Desserts", items: 8, status: "Active" },
  { id: "CAT004", name: "Beverages", items: 10, status: "Active" },
];

export const demoMenuItems = [
  {
    id: "ITEM001",
    name: "Paneer Tikka",
    category: "Starters",
    price: 249,
    foodType: "Veg",
    availability: "Available",
  },
  {
    id: "ITEM002",
    name: "Chicken Biryani",
    category: "Main Course",
    price: 349,
    foodType: "Non-Veg",
    availability: "Available",
  },
  {
    id: "ITEM003",
    name: "Chocolate Brownie",
    category: "Desserts",
    price: 149,
    foodType: "Veg",
    availability: "Available",
  },
  {
    id: "ITEM004",
    name: "Fresh Lime Soda",
    category: "Beverages",
    price: 99,
    foodType: "Veg",
    availability: "Unavailable",
  },
];

export const demoAdditives = [
  { id: "ADD001", name: "Extra Cheese", price: 40, status: "Active" },
  { id: "ADD002", name: "Extra Spicy", price: 20, status: "Active" },
  { id: "ADD003", name: "Extra Butter", price: 30, status: "Active" },
];

export const demoExtras = [
  { id: "EXT001", name: "French Fries", price: 99, status: "Active" },
  { id: "EXT002", name: "Garlic Bread", price: 79, status: "Active" },
  { id: "EXT003", name: "Extra Dip", price: 25, status: "Active" },
];

export const demoVariants = [
  { id: "VAR001", name: "Regular", menuItem: "Chicken Biryani", price: 349 },
  { id: "VAR002", name: "Large", menuItem: "Chicken Biryani", price: 449 },
  { id: "VAR003", name: "Half", menuItem: "Paneer Tikka", price: 149 },
];

export const demoDashboardStats = {
  totalRestaurants: 12,
  totalBranches: 28,
  totalOrders: 1248,
  totalRevenue: 485600,
  totalCustomers: 856,
  activeRestaurants: 10,
};

export const demoRecentOrders = [
  {
    id: "QR-2481",
    customer: "Rahul Kumar",
    restaurant: "Olive & Oak",
    amount: 1250,
    status: "Completed",
  },
  {
    id: "QR-2482",
    customer: "Priya Sharma",
    restaurant: "Copper & Thyme",
    amount: 850,
    status: "Preparing",
  },
  {
    id: "QR-2483",
    customer: "Arjun Reddy",
    restaurant: "Saffron Table",
    amount: 650,
    status: "Pending",
  },
  {
    id: "QR-2484",
    customer: "Sneha Rao",
    restaurant: "Olive & Oak",
    amount: 1450,
    status: "Completed",
  },
];
