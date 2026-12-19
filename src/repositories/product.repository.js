const prisma = require("../config/prisma");

async function findAll({ skip, take }) {
  return prisma.product.findMany({
    where: { isActive: true },
    include: {
      variants: {
        where: { isActive: true },
        orderBy: { weightGrams: "asc" },
      },
      images: {
        orderBy: { sortOrder: "asc" },
      },
    },
    orderBy: { createdAt: "desc" },
    skip,
    take,
  });
}

async function countAll() {
  return prisma.product.count({
    where: { isActive: true },
  });
}

async function findById(id) {
  return prisma.product.findFirst({
    where: {
      id,
      isActive: true,
    },
    include: {
      variants: {
        where: { isActive: true },
        orderBy: { weightGrams: "asc" },
      },
      images: {
        orderBy: { sortOrder: "asc" },
      },
    },
  });
}

async function findBySlug(slug) {
  return prisma.product.findUnique({
    where: { slug },
  });
}

async function create({ variants, ...productData }) {
  return prisma.product.create({
    data: {
      ...productData,
      variants: {
        create: variants,
      },
    },
    include: {
      variants: {
        orderBy: { weightGrams: "asc" },
      },
      images: true,
    },
  });
}

async function update(id, data) {
  return prisma.product.update({
    where: { id },
    data,
    include: {
      variants: true,
      images: true,
    },
  });
}

async function deactivate(id) {
  return prisma.product.update({
    where: { id },
    data: {
      isActive: false,
      variants: {
        updateMany: {
          where: {},
          data: { isActive: false },
        },
      },
    },
  });
}

module.exports = {
  findAll,
  countAll,
  findById,
  findBySlug,
  create,
  update,
  deactivate,
};
