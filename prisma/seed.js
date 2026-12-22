
require("dotenv").config();

const bcrypt = require("bcryptjs");
const prisma = require("../src/config/prisma");

async function main() {
  const phone = process.env.SEED_ADMIN_PHONE;
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!phone || !password) {
    throw new Error("SEED_ADMIN_PHONE and SEED_ADMIN_PASSWORD are required");
  }

  if (!/^09\d{9}$/.test(phone)) {
    throw new Error("SEED_ADMIN_PHONE must be a valid Iranian mobile number");
  }

  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("Admin password must be between 8 and 72 bytes");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.user.upsert({
    where: { phone },
    update: {},
    create: {
      phone,
      passwordHash,
      role: "ADMIN",
    },
  });

  const products = [
    {
      name: "عسل طبیعی گون",
      slug: "natural-gavan-honey",
      description: "عسل طبیعی گون با عطر و طعم ویژه.",
      variants: [
        { weightGrams: 500, price: 450000, stockQuantity: 20, sku: "GAVAN-500" },
        { weightGrams: 1000, price: 850000, stockQuantity: 15, sku: "GAVAN-1000" },
      ],
    },
    {
      name: "عسل طبیعی آویشن",
      slug: "natural-thyme-honey",
      description: "عسل طبیعی آویشن با طعم معطر.",
      variants: [
        { weightGrams: 500, price: 500000, stockQuantity: 18, sku: "THYME-500" },
        { weightGrams: 1000, price: 950000, stockQuantity: 12, sku: "THYME-1000" },
      ],
    },
    {
      name: "عسل طبیعی کنار",
      slug: "natural-sidr-honey",
      description: "عسل طبیعی کنار با طعم خاص.",
      variants: [
        { weightGrams: 500, price: 650000, stockQuantity: 10, sku: "SIDR-500" },
        { weightGrams: 1000, price: 1250000, stockQuantity: 8, sku: "SIDR-1000" },
      ],
    },
  ];

  for (const product of products) {
    const { variants, ...productData } = product;

    await prisma.product.upsert({
      where: { slug: product.slug },
      update: {
        name: productData.name,
        description: productData.description,
        isActive: true,
      },
      create: {
        ...productData,
        isActive: true,
        variants: {
          create: variants,
        },
      },
    });
  }

  console.log("Seed completed successfully");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
