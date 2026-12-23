const request = require("supertest");
const app = require("../src/app");
const prisma = require("../src/config/prisma");
const jwt = require("jsonwebtoken");

async function createProduct(data = {}) {
  return prisma.product.create({
    data: {
      name: data.name || "Natural Honey",
      slug: data.slug || "natural-honey",
      description: data.description || "Pure natural honey",
      variants: {
        create: [
          {
            weightGrams: 500,
            price: 250000,
            stockQuantity: 10,
          },
        ],
      },
      categories: {
        connect: (data.categoryIds || []).map((id) => ({ id })),
      },
    },
  });
}

async function createAuthToken(role) {
  const user = await prisma.user.create({
    data: {
      phone: role === "ADMIN" ? "09120000001" : "09120000002",
      passwordHash: "test-password-hash",
      role,
    },
  });

  return jwt.sign({ role }, process.env.JWT_SECRET, {
    subject: user.id,
    expiresIn: "1h",
  });
}

describe("Product API", () => {
  describe("GET /api/products", () => {
    it("should return an empty product list", async () => {
      const response = await request(app).get("/api/products");

      expect(response.status).toBe(200);
      expect(response.body.status).toBe("success");
      expect(response.body.data.products).toEqual([]);
      expect(response.body.data.pagination.total).toBe(0);
    });

    it("should return existing products", async () => {
      await createProduct();

      const response = await request(app).get("/api/products");

      expect(response.status).toBe(200);
      expect(response.body.data.products).toHaveLength(1);
      expect(response.body.data.products[0].name).toBe("Natural Honey");
      expect(response.body.data.products[0].variants).toHaveLength(1);
    });

    it("should return image URLs with the product list", async () => {
      const product = await createProduct();

      const image = await prisma.productImage.create({
        data: {
          productId: product.id,
          storageKey: "test-product-image.webp",
          isPrimary: true,
        },
      });

      const response = await request(app).get("/api/products");

      expect(response.status).toBe(200);
      expect(response.body.data.products[0].images).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: image.id,
            storageKey: image.storageKey,
            url: `/uploads/${image.storageKey}`,
          }),
        ]),
      );
    });

    it("should paginate products correctly", async () => {
      await createProduct({
        name: "Honey One",
        slug: "honey-one",
      });

      await createProduct({
        name: "Honey Two",
        slug: "honey-two",
      });

      const response = await request(app).get("/api/products?page=1&limit=1");

      expect(response.status).toBe(200);
      expect(response.body.data.products).toHaveLength(1);
      expect(response.body.data.pagination).toEqual({
        page: 1,
        limit: 1,
        total: 2,
        totalPages: 2,
      });
    });

    it("should reject an invalid page number", async () => {
      const response = await request(app).get("/api/products?page=0");

      expect(response.status).toBe(400);
      expect(response.body.status).toBe("error");
      expect(response.body.message).toBe("Page must be a positive integer");
    });

    it("should reject an invalid limit", async () => {
      const response = await request(app).get("/api/products?limit=100");

      expect(response.status).toBe(400);
      expect(response.body.status).toBe("error");
      expect(response.body.message).toBe("Limit must be between 1 and 50");
    });

    it("should search products by name", async () => {
      await createProduct({
        name: "Natural Mountain Honey",
        slug: "natural-mountain-honey",
      });

      await createProduct({
        name: "Fresh Olive Oil",
        slug: "fresh-olive-oil",
      });

      const response = await request(app).get("/api/products?q=Mountain");

      expect(response.status).toBe(200);
      expect(response.body.data.products).toHaveLength(1);
      expect(response.body.data.products[0].name).toBe(
        "Natural Mountain Honey",
      );
    });

    it("should search products by category name", async () => {
      const category = await prisma.category.create({
        data: {
          name: "Mountain Honey",
          slug: "mountain-honey",
        },
      });

      await createProduct({
        name: "Product One",
        slug: "product-one",
        categoryIds: [category.id],
      });

      const response = await request(app).get("/api/products?q=Mountain");

      expect(response.status).toBe(200);
      expect(response.body.data.products).toHaveLength(1);
      expect(response.body.data.products[0].name).toBe("Product One");
    });

    it("should filter products by category slug", async () => {
      const category = await prisma.category.create({
        data: {
          name: "Spring Honey",
          slug: "spring-honey",
        },
      });

      await createProduct({
        name: "Spring Product",
        slug: "spring-product",
        categoryIds: [category.id],
      });

      await createProduct({
        name: "Other Product",
        slug: "other-product",
      });

      const response = await request(app).get(
        "/api/products?category=spring-honey",
      );

      expect(response.status).toBe(200);
      expect(response.body.data.products).toHaveLength(1);
      expect(response.body.data.products[0].name).toBe("Spring Product");
    });
  });

  describe("GET /api/products/:id", () => {
    it("should return 404 when product does not exist", async () => {
      const response = await request(app).get(
        "/api/products/00000000-0000-4000-8000-000000000000",
      );

      expect(response.status).toBe(404);
      expect(response.body.status).toBe("error");
      expect(response.body.message).toBe("Product not found");
    });

    it("should return image URLs with product details", async () => {
      const product = await createProduct();

      const image = await prisma.productImage.create({
        data: {
          productId: product.id,
          storageKey: "test-product-detail-image.webp",
          isPrimary: true,
        },
      });

      const response = await request(app).get(`/api/products/${product.id}`);

      expect(response.status).toBe(200);
      expect(response.body.data.product.images).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: image.id,
            storageKey: image.storageKey,
            url: `/uploads/${image.storageKey}`,
          }),
        ]),
      );
    });

    it("should return an existing product by ID", async () => {
      const product = await createProduct();

      const response = await request(app).get(`/api/products/${product.id}`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe("success");
      expect(response.body.data.product.id).toBe(product.id);
      expect(response.body.data.product.name).toBe("Natural Honey");
      expect(response.body.data.product.variants).toHaveLength(1);
    });
  });

  describe("POST /api/products", () => {
    const validProduct = {
      name: "Natural Honey",
      slug: "natural-honey",
      description: "Pure natural honey",
      variants: [
        {
          weightGrams: 500,
          price: 250000,
          stockQuantity: 10,
        },
        {
          weightGrams: 1000,
          price: 450000,
          stockQuantity: 5,
        },
      ],
    };

    it("should reject a request without authentication", async () => {
      const response = await request(app)
        .post("/api/products")
        .send(validProduct);

      expect(response.status).toBe(401);
      expect(response.body.message).toBe("Authentication required");
    });

    it("should reject a CUSTOMER user", async () => {
      const token = await createAuthToken("CUSTOMER");

      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${token}`)
        .send(validProduct);

      expect(response.status).toBe(403);
      expect(response.body.message).toBe("Admin access required");
    });

    it("should create a product with multiple variants as ADMIN", async () => {
      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${token}`)
        .send(validProduct);

      expect(response.status).toBe(201);
      expect(response.body.status).toBe("success");
      expect(response.body.data.product.name).toBe("Natural Honey");
      expect(response.body.data.product.variants).toHaveLength(2);
    });

    it("should assign categories to a product as ADMIN", async () => {
      const token = await createAuthToken("ADMIN");

      const category = await prisma.category.create({
        data: {
          name: "Spring Honey",
          slug: "spring-honey",
          description: "Natural spring honey",
        },
      });

      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${token}`)
        .send({
          ...validProduct,
          categoryIds: [category.id],
        });

      expect(response.status).toBe(201);
      expect(response.body.status).toBe("success");

      const product = response.body.data.product;

      expect(product.categories).toHaveLength(1);
      expect(product.categories[0]).toMatchObject({
        id: category.id,
        name: "Spring Honey",
        slug: "spring-honey",
      });
    });

    it("should reject a product without variants", async () => {
      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${token}`)
        .send({
          name: "Natural Honey",
          slug: "natural-honey",
          variants: [],
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "At least one product variant is required",
      );
    });

    it("should reject an invalid variant weight", async () => {
      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${token}`)
        .send({
          ...validProduct,
          variants: [
            {
              weightGrams: -500,
              price: 250000,
              stockQuantity: 10,
            },
          ],
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "Variant weight must be a positive integer",
      );
    });

    it("should reject duplicate product slugs", async () => {
      const token = await createAuthToken("ADMIN");

      await createProduct();

      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${token}`)
        .send(validProduct);

      expect(response.status).toBe(409);
      expect(response.body.message).toBe("Product slug already exists");
    });

    it("should reject a non-object request body", async () => {
      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${token}`)
        .send(null);

      expect(response.status).toBe(400);
      expect(response.body.message).toBe("Request body must be a JSON object");
    });

    it("should reject a non-string product name", async () => {
      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${token}`)
        .send({
          ...validProduct,
          name: 123,
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe("Product name is required");
    });

    it("should reject a null variant", async () => {
      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${token}`)
        .send({
          ...validProduct,
          variants: [null],
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "Each product variant must be an object",
      );
    });

    it("should reject an invalid variant price", async () => {
      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${token}`)
        .send({
          ...validProduct,
          variants: [
            {
              weightGrams: 500,
              price: 0,
            },
          ],
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "Variant price must be a positive integer",
      );
    });

    it("should reject negative stock quantity", async () => {
      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${token}`)
        .send({
          ...validProduct,
          variants: [
            {
              weightGrams: 500,
              price: 250000,
              stockQuantity: -1,
            },
          ],
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "Stock quantity must be a non-negative integer",
      );
    });

    it("should reject duplicate variant weights", async () => {
      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${token}`)
        .send({
          ...validProduct,
          variants: [
            { weightGrams: 500, price: 250000 },
            { weightGrams: 500, price: 300000 },
          ],
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe("Variant weights must be unique");
    });

    it("should reject a non-string variant SKU", async () => {
      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${token}`)
        .send({
          ...validProduct,
          variants: [
            {
              weightGrams: 500,
              price: 250000,
              sku: 123,
            },
          ],
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe("Variant SKU must be a string");
    });

    it("should reject a product without a name", async () => {
      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${token}`)
        .send({
          slug: "test-product",
          variants: [{ weightGrams: 500, price: 250000 }],
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe("Product name is required");
    });

    it("should reject a product without a slug", async () => {
      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${token}`)
        .send({
          name: "Test Product",
          variants: [{ weightGrams: 500, price: 250000 }],
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe("Product slug is required");
    });

    it("should reject a non-string product description", async () => {
      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${token}`)
        .send({
          name: "Test Product",
          slug: "test-product",
          description: 123,
          variants: [{ weightGrams: 500, price: 250000 }],
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "Product description must be a string",
      );
    });

    it("should reject a fractional stock quantity", async () => {
      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${token}`)
        .send({
          name: "Test Product",
          slug: "test-product",
          variants: [
            {
              weightGrams: 500,
              price: 250000,
              stockQuantity: 1.5,
            },
          ],
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "Stock quantity must be a non-negative integer",
      );
    });
  });

  describe("PATCH /api/products/:id", () => {
    it("should reject a request without authentication", async () => {
      const product = await createProduct();

      const response = await request(app)
        .patch(`/api/products/${product.id}`)
        .send({ name: "Updated Honey" });

      expect(response.status).toBe(401);
    });

    it("should reject a CUSTOMER user", async () => {
      const product = await createProduct();
      const token = await createAuthToken("CUSTOMER");

      const response = await request(app)
        .patch(`/api/products/${product.id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ name: "Updated Honey" });

      expect(response.status).toBe(403);
    });

    it("should update a product as ADMIN", async () => {
      const product = await createProduct();
      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .patch(`/api/products/${product.id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ name: "Premium Honey" });

      expect(response.status).toBe(200);
      expect(response.body.data.product.name).toBe("Premium Honey");
    });

    it("should update product categories as ADMIN", async () => {
      const token = await createAuthToken("ADMIN");

      const product = await createProduct();

      const category = await prisma.category.create({
        data: {
          name: "Mountain Honey",
          slug: "mountain-honey",
        },
      });

      const response = await request(app)
        .patch(`/api/products/${product.id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          categoryIds: [category.id],
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe("success");
      expect(response.body.data.product.categories).toHaveLength(1);

      expect(response.body.data.product.categories[0]).toMatchObject({
        id: category.id,
        name: "Mountain Honey",
        slug: "mountain-honey",
      });
    });

    it("should return 404 when product does not exist", async () => {
      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .patch("/api/products/00000000-0000-4000-8000-000000000000")
        .set("Authorization", `Bearer ${token}`)
        .send({ name: "Updated Honey" });

      expect(response.status).toBe(404);
    });

    it("should reject a duplicate slug", async () => {
      const firstProduct = await createProduct({
        name: "Honey One",
        slug: "honey-one",
      });

      const secondProduct = await createProduct({
        name: "Honey Two",
        slug: "honey-two",
      });

      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .patch(`/api/products/${secondProduct.id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ slug: firstProduct.slug });

      expect(response.status).toBe(409);
    });

    it("should reject an empty product name", async () => {
      const product = await createProduct();
      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .patch(`/api/products/${product.id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ name: "   " });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "Product name must be a non-empty string",
      );
    });

    it("should reject a non-string product name", async () => {
      const product = await createProduct();
      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .patch(`/api/products/${product.id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ name: 123 });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "Product name must be a non-empty string",
      );
    });

    it("should reject a non-string slug", async () => {
      const product = await createProduct();
      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .patch(`/api/products/${product.id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ slug: 123 });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "Product slug must be a non-empty string",
      );
    });

    it("should reject a non-string description", async () => {
      const product = await createProduct();
      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .patch(`/api/products/${product.id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ description: 123 });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "Product description must be a string",
      );
    });

    it("should reject an empty update body", async () => {
      const product = await createProduct();
      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .patch(`/api/products/${product.id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.message).toBe("No valid fields provided for update");
    });

    it("should allow updating a product with its existing slug", async () => {
      const product = await createProduct();
      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .patch(`/api/products/${product.id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ slug: product.slug });

      expect(response.status).toBe(200);
      expect(response.body.data.product.slug).toBe(product.slug);
    });

    it("should set description to null when updated with an empty string", async () => {
      const product = await createProduct();
      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .patch(`/api/products/${product.id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ description: "" });

      expect(response.status).toBe(200);
      expect(response.body.data.product.description).toBeNull();
    });
  });

  describe("DELETE /api/products/:id", () => {
    it("should reject a request without authentication", async () => {
      const product = await createProduct();

      const response = await request(app).delete(`/api/products/${product.id}`);

      expect(response.status).toBe(401);
    });

    it("should reject a CUSTOMER user", async () => {
      const product = await createProduct();
      const token = await createAuthToken("CUSTOMER");

      const response = await request(app)
        .delete(`/api/products/${product.id}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(403);
    });

    it("should deactivate a product and its variants as ADMIN", async () => {
      const product = await createProduct();
      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .delete(`/api/products/${product.id}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);

      const deletedProduct = await prisma.product.findUnique({
        where: { id: product.id },
        include: { variants: true },
      });

      expect(deletedProduct.isActive).toBe(false);
      expect(deletedProduct.variants[0].isActive).toBe(false);

      const publicResponse = await request(app).get("/api/products");

      expect(publicResponse.body.data.products).toHaveLength(0);
    });

    it("should return 404 when product does not exist", async () => {
      const token = await createAuthToken("ADMIN");

      const response = await request(app)
        .delete("/api/products/00000000-0000-4000-8000-000000000000")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(404);
    });
  });
});
