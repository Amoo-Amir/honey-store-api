const categoryRepository = require("../repositories/category.repository");

function createError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function validateObjectInput(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw createError("Request body must be a JSON object", 400);
  }
}

async function getCategories(query) {
  const page = Number(query.page ?? 1);
  const limit = Number(query.limit ?? 10);

  if (!Number.isInteger(page) || page < 1) {
    throw createError("Page must be a positive integer", 400);
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw createError("Limit must be between 1 and 50", 400);
  }

  const skip = (page - 1) * limit;

  const [categories, total] = await Promise.all([
    categoryRepository.findAll({ skip, take: limit }),
    categoryRepository.countAll(),
  ]);

  return {
    categories,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

async function getCategoryById(id) {
  const category = await categoryRepository.findById(id);

  if (!category) {
    throw createError("Category not found", 404);
  }

  return category;
}

async function createCategory(data) {
  validateObjectInput(data);

  const name = typeof data.name === "string" ? data.name.trim() : "";
  const slug = typeof data.slug === "string" ? data.slug.trim() : "";

  if (!name) {
    throw createError("Category name is required", 400);
  }

  if (!slug) {
    throw createError("Category slug is required", 400);
  }

  if (
    data.description !== undefined &&
    data.description !== null &&
    typeof data.description !== "string"
  ) {
    throw createError("Category description must be a string", 400);
  }

  const existingCategory = await categoryRepository.findBySlug(slug);

  if (existingCategory) {
    throw createError("Category slug already exists", 409);
  }

  return categoryRepository.create({
    name,
    slug,
    description: data.description?.trim() || null,
  });
}

async function updateCategory(id, data) {
  validateObjectInput(data);

  const existingCategory = await categoryRepository.findById(id);

  if (!existingCategory) {
    throw createError("Category not found", 404);
  }

  const updateData = {};

  if (data.name !== undefined) {
    if (typeof data.name !== "string" || !data.name.trim()) {
      throw createError("Category name must be a non-empty string", 400);
    }

    updateData.name = data.name.trim();
  }

  if (data.slug !== undefined) {
    if (typeof data.slug !== "string" || !data.slug.trim()) {
      throw createError("Category slug must be a non-empty string", 400);
    }

    const slug = data.slug.trim();

    if (slug !== existingCategory.slug) {
      const slugOwner = await categoryRepository.findBySlug(slug);

      if (slugOwner) {
        throw createError("Category slug already exists", 409);
      }
    }

    updateData.slug = slug;
  }

  if (data.description !== undefined) {
    if (data.description !== null && typeof data.description !== "string") {
      throw createError("Category description must be a string or null", 400);
    }

    updateData.description = data.description?.trim() || null;
  }

  if (Object.keys(updateData).length === 0) {
    throw createError("No valid fields provided for update", 400);
  }

  return categoryRepository.update(id, updateData);
}

async function deleteCategory(id) {
  const category = await categoryRepository.findById(id);

  if (!category) {
    throw createError("Category not found", 404);
  }

  return categoryRepository.deactivate(id);
}

module.exports = {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
};
