const prisma = require("../config/prisma");

async function findByPhone(phone) {
  return prisma.user.findUnique({
    where: { phone },
  });
}

async function createUser({ phone, passwordHash }) {
  return prisma.user.create({
    data: {
      phone,
      passwordHash,
    },
    select: {
      id: true,
      phone: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

async function findById(id) {
  return prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      phone: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

module.exports = {
  findByPhone,
  createUser,
  findById,
};
