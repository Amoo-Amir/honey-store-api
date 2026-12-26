const request = require("supertest");
const app = require("../src/app");
const prisma = require("../src/config/prisma");
const jwt = require("jsonwebtoken");

async function createAuthToken(role = "CUSTOMER") {
  const user = await prisma.user.create({
    data: {
      phone: role === "ADMIN" ? "09120000001" : "09120000002",
      passwordHash: "test-password-hash",
      role,
    },
  });

  const token = jwt.sign({ role }, process.env.JWT_SECRET, {
    subject: user.id,
    expiresIn: "1h",
  });

  return { user, token };
}

async function createProduct({
  name = "Natural Honey",
  slug = "natural-honey",
  stockQuantity = 10,
  reservedQuantity = 0,
  isActive = true,
  variantIsActive = true,
} = {}) {
  return prisma.product.create({
    data: {
      name,
      slug,
      isActive,
      variants: {
        create: [
          {
            weightGrams: 500,
            price: 250000,
            stockQuantity,
            reservedQuantity,
            isActive: variantIsActive,
          },
        ],
      },
    },
    include: {
      variants: true,
    },
  });
}

describe("Cart API", () => {
  describe("Authentication", () => {
    it("should reject a request without authentication", async () => {
      const response = await request(app).get("/api/cart");

      expect(response.status).toBe(401);
      expect(response.body.message).toBe("Authentication required");
    });
  });

  describe("GET /api/cart", () => {
    it("should return an empty cart for a new user", async () => {
      const { token } = await createAuthToken();

      const response = await request(app)
        .get("/api/cart")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe("success");
      expect(response.body.data.cart.items).toEqual([]);
      expect(response.body.data.cart.totalItems).toBe(0);
      expect(response.body.data.cart.totalAmount).toBe(0);
    });

    it("should return the user's cart with its items", async () => {
      const { token, user } = await createAuthToken();
      const product = await createProduct();

      const cart = await prisma.cart.create({
        data: {
          userId: user.id,
          items: {
            create: {
              variantId: product.variants[0].id,
              quantity: 2,
            },
          },
        },
      });

      const response = await request(app)
        .get("/api/cart")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.cart.id).toBe(cart.id);
      expect(response.body.data.cart.items).toHaveLength(1);
      expect(response.body.data.cart.items[0]).toMatchObject({
        quantity: 2,
        subtotal: 500000,
        variant: {
          id: product.variants[0].id,
          price: 250000,
          availableQuantity: 10,
        },
        product: {
          name: "Natural Honey",
          slug: "natural-honey",
        },
      });

      expect(response.body.data.cart.totalItems).toBe(2);
      expect(response.body.data.cart.totalAmount).toBe(500000);
    });

    it("should calculate availability using reserved stock", async () => {
      const { token, user } = await createAuthToken();

      const product = await createProduct({
        stockQuantity: 10,
        reservedQuantity: 4,
      });

      await prisma.cart.create({
        data: {
          userId: user.id,
          items: {
            create: {
              variantId: product.variants[0].id,
              quantity: 3,
            },
          },
        },
      });

      const response = await request(app)
        .get("/api/cart")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.cart.items[0].variant.availableQuantity).toBe(
        6,
      );
      expect(response.body.data.cart.items[0].isAvailable).toBe(true);
    });

    it("should mark an item unavailable when its quantity exceeds available stock", async () => {
      const { token, user } = await createAuthToken();

      const product = await createProduct({
        stockQuantity: 5,
      });

      await prisma.cart.create({
        data: {
          userId: user.id,
          items: {
            create: {
              variantId: product.variants[0].id,
              quantity: 6,
            },
          },
        },
      });

      const response = await request(app)
        .get("/api/cart")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.cart.items[0].isAvailable).toBe(false);
    });
  });

  describe("POST /api/cart/items", () => {
    it("should add a product variant to the cart", async () => {
      const { token } = await createAuthToken();
      const product = await createProduct();

      const response = await request(app)
        .post("/api/cart/items")
        .set("Authorization", `Bearer ${token}`)
        .send({
          variantId: product.variants[0].id,
          quantity: 2,
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe("success");
      expect(response.body.data.cart.items).toHaveLength(1);
      expect(response.body.data.cart.items[0].quantity).toBe(2);
      expect(response.body.data.cart.totalAmount).toBe(500000);
    });

    it("should increase quantity when the variant already exists in the cart", async () => {
      const { token } = await createAuthToken();
      const product = await createProduct();

      await request(app)
        .post("/api/cart/items")
        .set("Authorization", `Bearer ${token}`)
        .send({
          variantId: product.variants[0].id,
          quantity: 2,
        });

      const response = await request(app)
        .post("/api/cart/items")
        .set("Authorization", `Bearer ${token}`)
        .send({
          variantId: product.variants[0].id,
          quantity: 3,
        });

      expect(response.status).toBe(200);
      expect(response.body.data.cart.items).toHaveLength(1);
      expect(response.body.data.cart.items[0].quantity).toBe(5);
      expect(response.body.data.cart.totalItems).toBe(5);
    });

    it("should reject a missing variant ID", async () => {
      const { token } = await createAuthToken();

      const response = await request(app)
        .post("/api/cart/items")
        .set("Authorization", `Bearer ${token}`)
        .send({ quantity: 1 });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe("Variant ID is required");
    });

    it("should reject an invalid quantity", async () => {
      const { token } = await createAuthToken();
      const product = await createProduct();

      const response = await request(app)
        .post("/api/cart/items")
        .set("Authorization", `Bearer ${token}`)
        .send({
          variantId: product.variants[0].id,
          quantity: 0,
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe("Quantity must be a positive integer");
    });

    it("should reject a fractional quantity", async () => {
      const { token } = await createAuthToken();
      const product = await createProduct();

      const response = await request(app)
        .post("/api/cart/items")
        .set("Authorization", `Bearer ${token}`)
        .send({
          variantId: product.variants[0].id,
          quantity: 1.5,
        });

      expect(response.status).toBe(400);
    });

    it("should reject a non-existing variant", async () => {
      const { token } = await createAuthToken();

      const response = await request(app)
        .post("/api/cart/items")
        .set("Authorization", `Bearer ${token}`)
        .send({
          variantId: "00000000-0000-4000-8000-000000000000",
          quantity: 1,
        });

      expect(response.status).toBe(404);
      expect(response.body.message).toBe(
        "Product variant not found or inactive",
      );
    });

    it("should reject an inactive variant", async () => {
      const { token } = await createAuthToken();
      const product = await createProduct({ variantIsActive: false });

      const response = await request(app)
        .post("/api/cart/items")
        .set("Authorization", `Bearer ${token}`)
        .send({
          variantId: product.variants[0].id,
          quantity: 1,
        });

      expect(response.status).toBe(404);
    });

    it("should reject a variant belonging to an inactive product", async () => {
      const { token } = await createAuthToken();
      const product = await createProduct({ isActive: false });

      const response = await request(app)
        .post("/api/cart/items")
        .set("Authorization", `Bearer ${token}`)
        .send({
          variantId: product.variants[0].id,
          quantity: 1,
        });

      expect(response.status).toBe(404);
    });

    it("should reject a quantity exceeding available stock", async () => {
      const { token } = await createAuthToken();
      const product = await createProduct({
        stockQuantity: 5,
        reservedQuantity: 2,
      });

      const response = await request(app)
        .post("/api/cart/items")
        .set("Authorization", `Bearer ${token}`)
        .send({
          variantId: product.variants[0].id,
          quantity: 4,
        });

      expect(response.status).toBe(409);
      expect(response.body.message).toBe(
        "Requested quantity exceeds available stock",
      );
    });

    it("should reject adding more than available stock to an existing item", async () => {
      const { token } = await createAuthToken();
      const product = await createProduct({ stockQuantity: 5 });

      await request(app)
        .post("/api/cart/items")
        .set("Authorization", `Bearer ${token}`)
        .send({
          variantId: product.variants[0].id,
          quantity: 3,
        });

      const response = await request(app)
        .post("/api/cart/items")
        .set("Authorization", `Bearer ${token}`)
        .send({
          variantId: product.variants[0].id,
          quantity: 3,
        });

      expect(response.status).toBe(409);
    });
  });

  describe("PATCH /api/cart/items/:itemId", () => {
    it("should update the quantity of a cart item", async () => {
      const { token, user } = await createAuthToken();
      const product = await createProduct();

      const cart = await prisma.cart.create({
        data: { userId: user.id },
      });

      const item = await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          variantId: product.variants[0].id,
          quantity: 2,
        },
      });

      const response = await request(app)
        .patch(`/api/cart/items/${item.id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ quantity: 4 });

      expect(response.status).toBe(200);
      expect(response.body.data.cart.items[0].quantity).toBe(4);
      expect(response.body.data.cart.totalAmount).toBe(1000000);
    });

    it("should reject an invalid quantity", async () => {
      const { token, user } = await createAuthToken();
      const product = await createProduct();

      const cart = await prisma.cart.create({
        data: { userId: user.id },
      });

      const item = await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          variantId: product.variants[0].id,
          quantity: 2,
        },
      });

      const response = await request(app)
        .patch(`/api/cart/items/${item.id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ quantity: -1 });

      expect(response.status).toBe(400);
    });

    it("should reject a quantity exceeding available stock", async () => {
      const { token, user } = await createAuthToken();
      const product = await createProduct({ stockQuantity: 5 });

      const cart = await prisma.cart.create({
        data: { userId: user.id },
      });

      const item = await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          variantId: product.variants[0].id,
          quantity: 2,
        },
      });

      const response = await request(app)
        .patch(`/api/cart/items/${item.id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ quantity: 6 });

      expect(response.status).toBe(409);
    });

    it("should return 404 for an item belonging to another user", async () => {
      const { token } = await createAuthToken();
      const { user: anotherUser } = await createAuthToken("ADMIN");
      const product = await createProduct();

      const cart = await prisma.cart.create({
        data: { userId: anotherUser.id },
      });

      const item = await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          variantId: product.variants[0].id,
          quantity: 1,
        },
      });

      const response = await request(app)
        .patch(`/api/cart/items/${item.id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ quantity: 2 });

      expect(response.status).toBe(404);
    });

    it("should reject updating an item whose product is inactive", async () => {
      const { token, user } = await createAuthToken();
      const product = await createProduct();

      const cart = await prisma.cart.create({
        data: { userId: user.id },
      });

      const item = await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          variantId: product.variants[0].id,
          quantity: 1,
        },
      });

      await prisma.product.update({
        where: { id: product.id },
        data: { isActive: false },
      });

      const response = await request(app)
        .patch(`/api/cart/items/${item.id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ quantity: 2 });

      expect(response.status).toBe(409);
      expect(response.body.message).toBe(
        "Product variant is no longer available",
      );
    });
  });

  describe("DELETE /api/cart/items/:itemId", () => {
    it("should remove an item from the cart", async () => {
      const { token, user } = await createAuthToken();
      const product = await createProduct();

      const cart = await prisma.cart.create({
        data: { userId: user.id },
      });

      const item = await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          variantId: product.variants[0].id,
          quantity: 2,
        },
      });

      const response = await request(app)
        .delete(`/api/cart/items/${item.id}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.cart.items).toEqual([]);
      expect(response.body.data.cart.totalItems).toBe(0);
    });

    it("should return 404 when removing another user's item", async () => {
      const { token } = await createAuthToken();
      const { user: anotherUser } = await createAuthToken("ADMIN");
      const product = await createProduct();

      const cart = await prisma.cart.create({
        data: { userId: anotherUser.id },
      });

      const item = await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          variantId: product.variants[0].id,
          quantity: 1,
        },
      });

      const response = await request(app)
        .delete(`/api/cart/items/${item.id}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(404);
    });

    it("should return 404 when the item does not exist", async () => {
      const { token } = await createAuthToken();

      const response = await request(app)
        .delete("/api/cart/items/00000000-0000-4000-8000-000000000000")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(404);
    });
  });

  describe("DELETE /api/cart", () => {
    it("should clear all items from the user's cart", async () => {
      const { token, user } = await createAuthToken();
      const productOne = await createProduct();
      const productTwo = await createProduct({
        name: "Mountain Honey",
        slug: "mountain-honey",
      });

      const cart = await prisma.cart.create({
        data: {
          userId: user.id,
          items: {
            create: [
              {
                variantId: productOne.variants[0].id,
                quantity: 2,
              },
              {
                variantId: productTwo.variants[0].id,
                quantity: 1,
              },
            ],
          },
        },
      });

      const response = await request(app)
        .delete("/api/cart")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.cart.id).toBe(cart.id);
      expect(response.body.data.cart.items).toEqual([]);
      expect(response.body.data.cart.totalItems).toBe(0);
      expect(response.body.data.cart.totalAmount).toBe(0);
    });
  });
});
