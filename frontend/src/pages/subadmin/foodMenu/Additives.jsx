
import React from "react";
import { PlusCircle } from "lucide-react";
import FoodMenuManager from "../../superadmin/foodMenu/FoodMenuManager";

export default function Additives() {
  return (
    <FoodMenuManager
      type="additives"
      title="Additives"
      subtitle="Manage additional ingredients and optional food add-ons."
      singular="Additive"
      icon={PlusCircle}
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
          placeholder: "e.g. 40",
        },
        {
          name: "description",
          label: "Description",
          type: "textarea",
          fullWidth: true,
          placeholder: "Describe this additive...",
        },
        {
          name: "availability",
          label: "Availability",
          type: "select",
          options: ["Available", "Unavailable"],
        },
      ]}
      columns={[
        { key: "name", label: "Additive Name" },
        { key: "price", label: "Additional Price" },
        { key: "availability", label: "Availability" },
      ]}
    />
  );
}
