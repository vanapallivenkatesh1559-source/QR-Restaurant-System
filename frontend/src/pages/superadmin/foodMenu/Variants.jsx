
import React from "react";
import { SlidersHorizontal } from "lucide-react";
import FoodMenuManager from "./FoodMenuManager";

export default function Variants() {
  return (
    <FoodMenuManager
      type="variants"
      title="Food Variants"
      subtitle="Manage food sizes, portions and pricing variations."
      singular="Variant"
      icon={SlidersHorizontal}
      fields={[
        {
          name: "name",
          label: "Variant Name",
          required: true,
          placeholder: "e.g. Large",
        },
        {
          name: "menuItemId",
          label: "Menu Item ID",
          required: true,
        },
        {
          name: "price",
          label: "Variant Price (₹)",
          type: "number",
          required: true,
        },
        {
          name: "description",
          label: "Description",
          type: "textarea",
          fullWidth: true,
        },
        {
          name: "restaurantId",
          label: "Restaurant ID",
          required: true,
        },
      ]}
      columns={[
        { key: "name", label: "Variant" },
        { key: "menuItemId", label: "Menu Item" },
        { key: "price", label: "Price" },
        { key: "description", label: "Description" },
      ]}
    />
  );
}
