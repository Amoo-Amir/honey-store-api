const cartRepository = require("../repositories/cart.repository");

function createError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function validateQuantity(quantity) {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw createError("Quantity must be a positive integer", 400);
  }
}

function validateVariantId(variantId) {
  if (typeof variantId !== "string" || !variantId.trim()) {
    throw createError("Variant ID is required", 400);
  }
}

function formatCart(cart) {
  const items = cart.items.map((item) => {
    const variant = item.variant;
    const product = variant.product;

    const availableQuantity = Math.max(
      0,
      variant.stockQuantity - variant.reservedQuantity,
    );

    const subtotal = variant.price * item.quantity;

    return {
      id: item.id,
      quantity: item.quantity,
      subtotal,
      isAvailable:
        product.isActive &&
        variant.isActive &&
        availableQuantity >= item.quantity,
      variant: {
        id: variant.id,
        weightGrams: variant.weightGrams,
        price: variant.price,
        stockQuantity: variant.stockQuantity,
        reservedQuantity: variant.reservedQuantity,
        availableQuantity,
        sku: variant.sku,
      },
      product: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        images: product.images,
        categories: product.categories,
      },
    };
  });

  return {
    id: cart.id,
    items,
    totalItems: items.reduce((total, item) => total + item.quantity, 0),
    totalAmount: items.reduce((total, item) => total + item.subtotal, 0),
    createdAt: cart.createdAt,
    updatedAt: cart.updatedAt,
  };
}

async function getCart(userId) {
  const cart = await cartRepository.findOrCreateByUserId(userId);
  const populatedCart = await cartRepository.findByUserId(userId);

  return formatCart(populatedCart || cart);
}

async function addItem(userId, data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw createError("Request body must be a JSON object", 400);
  }

  validateVariantId(data.variantId);
  validateQuantity(data.quantity);

  const cart = await cartRepository.findOrCreateByUserId(userId);

  const variant = await cartRepository.findActiveVariantById(
    data.variantId.trim(),
  );

  if (!variant) {
    throw createError("Product variant not found or inactive", 404);
  }

  const availableQuantity = variant.stockQuantity - variant.reservedQuantity;

  const existingItem = await cartRepository.findItemByVariantId(
    cart.id,
    variant.id,
  );

  const newQuantity = (existingItem?.quantity || 0) + data.quantity;

  if (newQuantity > availableQuantity) {
    throw createError("Requested quantity exceeds available stock", 409);
  }

  if (existingItem) {
    await cartRepository.updateItemQuantity(existingItem.id, newQuantity);
  } else {
    await cartRepository.createItem({
      cartId: cart.id,
      variantId: variant.id,
      quantity: newQuantity,
    });
  }

  return getCart(userId);
}

async function updateItem(userId, itemId, quantity) {
  validateQuantity(quantity);

  const cart = await cartRepository.findOrCreateByUserId(userId);

  const item = await cartRepository.findItemById(cart.id, itemId);

  if (!item) {
    throw createError("Cart item not found", 404);
  }

  const variant = item.variant;

  if (!variant.isActive || !variant.product.isActive) {
    throw createError("Product variant is no longer available", 409);
  }

  const availableQuantity = variant.stockQuantity - variant.reservedQuantity;

  if (quantity > availableQuantity) {
    throw createError("Requested quantity exceeds available stock", 409);
  }

  await cartRepository.updateItemQuantity(item.id, quantity);

  return getCart(userId);
}

async function removeItem(userId, itemId) {
  const cart = await cartRepository.findOrCreateByUserId(userId);

  const item = await cartRepository.findItemById(cart.id, itemId);

  if (!item) {
    throw createError("Cart item not found", 404);
  }

  await cartRepository.deleteItem(item.id);

  return getCart(userId);
}

async function clearCart(userId) {
  const cart = await cartRepository.findOrCreateByUserId(userId);

  await cartRepository.clearItems(cart.id);

  return getCart(userId);
}

module.exports = {
  getCart,
  addItem,
  updateItem,
  removeItem,
  clearCart,
};
