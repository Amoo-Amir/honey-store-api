
const prisma = require("../config/prisma");

async function findById(productId, imageId) {
  return prisma.productImage.findFirst({
    where: {
      id: imageId,
      productId,
    },
  });
}

async function findAllByProductId(productId) {
  return prisma.productImage.findMany({
    where: {
      productId,
    },
    orderBy: [
      { sortOrder: "asc" },
      { createdAt: "asc" },
    ],
  });
}

async function create(data) {
  return prisma.productImage.create({
    data,
  });
}

async function deleteById(imageId) {
  return prisma.productImage.delete({
    where: {
      id: imageId,
    },
  });
}

async function update(imageId, data) {
  return prisma.productImage.update({
    where: {
      id: imageId,
    },
    data,
  });
}

async function setPrimary(productId, imageId) {
  return prisma.$transaction(async (tx) => {
    const image = await tx.productImage.findFirst({
      where: {
        id: imageId,
        productId,
      },
    });

    if (!image) {
      return null;
    }

    await tx.productImage.updateMany({
      where: {
        productId,
      },
      data: {
        isPrimary: false,
      },
    });

    return tx.productImage.update({
      where: {
        id: imageId,
      },
      data: {
        isPrimary: true,
      },
    });
  });
}

module.exports = {
  findById,
  findAllByProductId,
  create,
  deleteById,
  update,
  setPrimary,
};
