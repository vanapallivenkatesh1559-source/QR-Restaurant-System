
import React from "react";
import { PackagePlus } from "lucide-react";
import FoodMenuManager from "./FoodMenuManager";

export default function Extras() {
  return (
    <FoodMenuManager
      type="extras"
      title="Extras"
      subtitle="Manage additional food products and optional sides."
      singular="Extra"
      icon={PackagePlus}
      fields={[
        {
          name: "name",
          label: "Extra Name",
          required: true,
          placeholder: "e.g. French Fries",
        },
        {
          name: "price",
          label: "Price (₹)",
          type: "number",
          required: true,
        },
        {
          name: "description",
          label: "Description",
          type: "textarea",
          fullWidth: true,
        },
      ]}
      columns={[
        { key: "name", label: "Extra Name" },
        { key: "description", label: "Description" },
        { key: "price", label: "Price" },
      ]}
    />
  );
}
