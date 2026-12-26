if (!process.env.TEST_DATABASE_URL) {
  throw new Error("TEST_DATABASE_URL is not configured");
}

if (process.env.TEST_DATABASE_URL === process.env.DATABASE_URL) {
  throw new Error("Test database must be different from development database");
}

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;

const prisma = require("../src/config/prisma");

beforeEach(async () => {
  await prisma.payment.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cart.deleteMany();

  await prisma.productImage.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});
