const productRepository = require("../repositories/product.repository");
const { formatProduct } = require("../utils/imageFormatter");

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

function validateVariants(variants) {
  if (!Array.isArray(variants) || variants.length === 0) {
    throw createError("At least one product variant is required", 400);
  }

  const usedWeights = new Set();

  for (const variant of variants) {
    if (!variant || typeof variant !== "object" || Array.isArray(variant)) {
      throw createError("Each product variant must be an object", 400);
    }

    if (!Number.isInteger(variant.weightGrams) || variant.weightGrams <= 0) {
      throw createError("Variant weight must be a positive integer", 400);
    }

    if (!Number.isInteger(variant.price) || variant.price <= 0) {
      throw createError("Variant price must be a positive integer", 400);
    }

    const stockQuantity = variant.stockQuantity ?? 0;

    if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
      throw createError("Stock quantity must be a non-negative integer", 400);
    }

    if (
      variant.sku !== undefined &&
      variant.sku !== null &&
      typeof variant.sku !== "string"
    ) {
      throw createError("Variant SKU must be a string", 400);
    }

    if (usedWeights.has(variant.weightGrams)) {
      throw createError("Variant weights must be unique", 400);
    }

    usedWeights.add(variant.weightGrams);
  }
}

async function getProducts(query) {
  const page = Number(query.page ?? 1);
  const limit = Number(query.limit ?? 10);

  if (!Number.isInteger(page) || page < 1) {
    throw createError("Page must be a positive integer", 400);
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw createError("Limit must be between 1 and 50", 400);
  }

  const skip = (page - 1) * limit;

  const [products, total] = await Promise.all([
    productRepository.findAll({ skip, take: limit }),
    productRepository.countAll(),
  ]);

  return {
    products: products.map(formatProduct),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

async function getProductById(id) {
  const product = await productRepository.findById(id);

  if (!product) {
    throw createError("Product not found", 404);
  }

  return formatProduct(product);
}

async function createProduct(data) {
  validateObjectInput(data);

  const name = typeof data.name === "string" ? data.name.trim() : "";
  const slug = typeof data.slug === "string" ? data.slug.trim() : "";

  if (!name) {
    throw createError("Product name is required", 400);
  }

  if (!slug) {
    throw createError("Product slug is required", 400);
  }

  if (data.description !== undefined && typeof data.description !== "string") {
    throw createError("Product description must be a string", 400);
  }

  validateVariants(data.variants);

  const existingProduct = await productRepository.findBySlug(slug);

  if (existingProduct) {
    throw createError("Product slug already exists", 409);
  }

  const variants = data.variants.map((variant) => ({
    weightGrams: variant.weightGrams,
    price: variant.price,
    stockQuantity: variant.stockQuantity ?? 0,
    sku: variant.sku?.trim() || null,
  }));

  const product = await productRepository.create({
    name,
    slug,
    description: data.description?.trim() || null,
    variants,
  });

  return formatProduct(product);
}

async function updateProduct(id, data) {
  validateObjectInput(data);

  const existingProduct = await productRepository.findById(id);

  if (!existingProduct) {
    throw createError("Product not found", 404);
  }

  const updateData = {};

  if (data.name !== undefined) {
    if (typeof data.name !== "string" || !data.name.trim()) {
      throw createError("Product name must be a non-empty string", 400);
    }

    updateData.name = data.name.trim();
  }

  if (data.slug !== undefined) {
    if (typeof data.slug !== "string" || !data.slug.trim()) {
      throw createError("Product slug must be a non-empty string", 400);
    }

    const slug = data.slug.trim();

    if (slug !== existingProduct.slug) {
      const slugOwner = await productRepository.findBySlug(slug);

      if (slugOwner) {
        throw createError("Product slug already exists", 409);
      }
    }

    updateData.slug = slug;
  }

  if (data.description !== undefined) {
    if (typeof data.description !== "string") {
      throw createError("Product description must be a string", 400);
    }

    updateData.description = data.description.trim() || null;
  }

  if (Object.keys(updateData).length === 0) {
    throw createError("No valid fields provided for update", 400);
  }

  const updatedProduct = await productRepository.update(id, updateData);

  return formatProduct(updatedProduct);
}

async function deleteProduct(id) {
  const product = await productRepository.findById(id);

  if (!product) {
    throw createError("Product not found", 404);
  }

  return productRepository.deactivate(id);
}

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
