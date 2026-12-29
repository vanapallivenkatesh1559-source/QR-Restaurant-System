
import { Utensils } from "lucide-react";
import FoodMenuManager from "./FoodMenuManager";

export default function MenuItems() {
  return (
    <FoodMenuManager
      type="menuItems"
      title="Menu Items"
      subtitle="Manage food products, pricing and availability."
      singular="Menu Item"
      icon={Utensils}
      fields={[
        {
          name: "name",
          label: "Food Name",
          required: true,
          placeholder: "e.g. Paneer Tikka",
        },
        {
          name: "categoryId",
          label: "Category",
          placeholder: "Select food category (optional)",
        },
        {
          name: "price",
          label: "Price (₹)",
          type: "number",
          required: true,
          placeholder: "e.g. 250",
        },
        {
          name: "image",
          label: "Food Image",
          type: "file",
        },
        {
          name: "foodType",
          label: "Food Type",
          type: "select",
          options: ["Veg", "Non-Veg", "Vegan", "Egg"],
        },
        {
          name: "availability",
          label: "Availability",
          type: "select",
          options: ["Available", "Unavailable"],
        },
        {
          name: "description",
          label: "Description",
          type: "textarea",
          fullWidth: true,
          placeholder: "Enter food item description",
        },
      ]}
      columns={[
        { key: "name", label: "Food Item" },
        { key: "categoryId", label: "Category" },
        { key: "price", label: "Price (₹)" },
        { key: "foodType", label: "Food Type" },
        { key: "availability", label: "Availability" },
      ]}
    />
  );
}
