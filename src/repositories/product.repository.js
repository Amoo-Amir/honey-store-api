const prisma = require("../config/prisma");

async function findAll({ where, skip, take }) {
  return prisma.product.findMany({
    where,
    include: {
      variants: {
        where: { isActive: true },
        orderBy: { weightGrams: "asc" },
      },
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
    orderBy: { createdAt: "desc" },
    skip,
    take,
  });
}

async function countAll(where) {
  return prisma.product.count({ where });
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
      categories: {
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
  });
}

async function findBySlug(slug) {
  return prisma.product.findUnique({
    where: { slug },
  });
}

async function create({ variants, categoryIds = [], ...productData }) {
  return prisma.product.create({
    data: {
      ...productData,
      variants: {
        create: variants,
      },
      categories: {
        connect: categoryIds.map((id) => ({ id })),
      },
    },
    include: {
      variants: {
        orderBy: { weightGrams: "asc" },
      },
      images: true,
      categories: {
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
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
      categories: {
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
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
