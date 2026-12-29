
import React from "react";
import { Tags } from "lucide-react";
import FoodMenuManager from "./FoodMenuManager";

export default function FoodCategories() {
  return (
    <FoodMenuManager
      type="categories"
      title="Food Categories"
      subtitle="Organize and manage your restaurant food categories."
      singular="Category"
      icon={Tags}
      fields={[
        {
          name: "name",
          label: "Category Name",
          required: true,
          placeholder: "e.g. Starters",
        },
        {
          name: "image",
          label: "Category Image URL",
          placeholder: "https://example.com/image.jpg",
        },
        {
          name: "description",
          label: "Description",
          type: "textarea",
          fullWidth: true,
        },
        {
          name: "displayOrder",
          label: "Display Order",
          type: "number",
          defaultValue: 1,
        },
      ]}
      columns={[
        { key: "name", label: "Category Name" },
        { key: "image", label: "Image" },
        { key: "description", label: "Description" },
        { key: "displayOrder", label: "Display Order" },
      ]}
    />
  );
}
