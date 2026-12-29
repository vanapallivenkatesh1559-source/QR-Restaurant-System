import { foodMenuService } from "./foodMenuService";

const normalizeCategory = (category) => ({
  ...category,
  id: category._id || category.id,
});

export const getCategories = async (restaurantId) => {
  const categories = await foodMenuService.getAll(
    "categories",
    restaurantId
  );

  return categories.map(normalizeCategory);
};

export const addCategory = async (category, restaurantId) =>
  normalizeCategory(
    await foodMenuService.create(
      "categories",
      category,
      restaurantId
    )
  );

export const updateCategory = async (id, updates, restaurantId) =>
  normalizeCategory(
    await foodMenuService.update(
      "categories",
      id,
      updates,
      restaurantId
    )
  );

export const deleteCategory = (id, restaurantId) =>
  foodMenuService.delete("categories", id, restaurantId);

export const updateCategoryStatus = (id, status, restaurantId) =>
  foodMenuService.updateStatus(
    "categories",
    id,
    status,
    restaurantId
  );
