const prisma = require("../config/prisma");

async function findOrCreateByUserId(userId) {
  return prisma.cart.upsert({
    where: { userId },
    update: {},
    create: { userId },
  });
}

async function findByUserId(userId) {
  return prisma.cart.findUnique({
    where: { userId },
    include: {
      items: {
        orderBy: { createdAt: "asc" },
        include: {
          variant: {
            include: {
              product: {
                include: {
                  images: {
                    orderBy: { sortOrder: "asc" },
                  },
                  categories: {
                    where: { isActive: true },
                    select: {
                      id: true,
                      name: true,
                      slug: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });
}

async function findItemById(cartId, itemId) {
  return prisma.cartItem.findFirst({
    where: {
      id: itemId,
      cartId,
    },
    include: {
      variant: {
        include: {
          product: true,
        },
      },
    },
  });
}

async function findItemByVariantId(cartId, variantId) {
  return prisma.cartItem.findUnique({
    where: {
      cartId_variantId: {
        cartId,
        variantId,
      },
    },
  });
}

async function createItem({ cartId, variantId, quantity }) {
  return prisma.cartItem.create({
    data: {
      cartId,
      variantId,
      quantity,
    },
  });
}

async function updateItemQuantity(itemId, quantity) {
  return prisma.cartItem.update({
    where: { id: itemId },
    data: { quantity },
  });
}

async function deleteItem(itemId) {
  return prisma.cartItem.delete({
    where: { id: itemId },
  });
}

async function clearItems(cartId) {
  return prisma.cartItem.deleteMany({
    where: { cartId },
  });
}


async function findActiveVariantById(variantId) {
  return prisma.productVariant.findFirst({
    where: {
      id: variantId,
      isActive: true,
      product: {
        isActive: true,
      },
    },
    include: {
      product: true,
    },
  });
}


module.exports = {
  findOrCreateByUserId,
  findByUserId,
  findItemById,
  findItemByVariantId,
  createItem,
  updateItemQuantity,
  deleteItem,
  clearItems,
  findActiveVariantById
};
