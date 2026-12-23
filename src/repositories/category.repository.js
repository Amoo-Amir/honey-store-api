const prisma = require("../config/prisma");

async function findAll({ skip, take }) {
  return prisma.category.findMany({
    where: { isActive: true },
    include: {
      _count: {
        select: {
          products: {
            where: { isActive: true },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    skip,
    take,
  });
}

async function countAll() {
  return prisma.category.count({
    where: { isActive: true },
  });
}

async function findById(id) {
  return prisma.category.findFirst({
    where: {
      id,
      isActive: true,
    },
    include: {
      _count: {
        select: {
          products: {
            where: { isActive: true },
          },
        },
      },
    },
  });
}

async function findBySlug(slug) {
  return prisma.category.findUnique({
    where: { slug },
  });
}

async function create(data) {
  return prisma.category.create({
    data,
    include: {
      _count: {
        select: {
          products: {
            where: { isActive: true },
          },
        },
      },
    },
  });
}

async function update(id, data) {
  return prisma.category.update({
    where: { id },
    data,
    include: {
      _count: {
        select: {
          products: {
            where: { isActive: true },
          },
        },
      },
    },
  });
}

async function deactivate(id) {
  return prisma.category.update({
    where: { id },
    data: { isActive: false },
  });
}

async function findActiveByIds(ids) {
  return prisma.category.findMany({
    where: {
      id: { in: ids },
      isActive: true,
    },
    select: {
      id: true,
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
  findActiveByIds,
};
