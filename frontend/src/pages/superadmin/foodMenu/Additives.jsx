
import React from "react";
import { CookingPot } from "lucide-react";
import FoodMenuManager from "./FoodMenuManager";

export default function Additives() {
  return (
    <FoodMenuManager
      type="additives"
      title="Additives"
      subtitle="Manage optional ingredients and food customizations."
      singular="Additive"
      icon={CookingPot}
      fields={[
        {
          name: "name",
          label: "Additive Name",
          required: true,
          placeholder: "e.g. Extra Cheese",
        },
        {
          name: "price",
          label: "Additional Price (₹)",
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
        { key: "name", label: "Additive Name" },
        { key: "description", label: "Description" },
        { key: "price", label: "Additional Price" },
      ]}
    />
  );
}
