const request = require("supertest");
const app = require("../src/app");
const prisma = require("../src/config/prisma");
const jwt = require("jsonwebtoken");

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

async function createCategory(data = {}) {
  return prisma.category.create({
    data: {
      name: data.name || "Spring Honey",
      slug: data.slug || "spring-honey",
      description: data.description || "Natural spring honey",
    },
  });
}

describe("Category API", () => {
  let adminToken;
  let customerToken;

  beforeEach(async () => {
    adminToken = await createAuthToken("ADMIN");
    customerToken = await createAuthToken("CUSTOMER");
  });

  describe("GET /api/categories", () => {
    it("should return an empty category list", async () => {
      const response = await request(app).get("/api/categories");

      expect(response.status).toBe(200);
      expect(response.body.status).toBe("success");
      expect(response.body.data.categories).toEqual([]);
      expect(response.body.data.pagination.total).toBe(0);
    });

    it("should return existing active categories", async () => {
      await createCategory();
      await createCategory({
        name: "Mountain Honey",
        slug: "mountain-honey",
      });

      const response = await request(app).get("/api/categories");

      expect(response.status).toBe(200);
      expect(response.body.data.categories).toHaveLength(2);
      expect(response.body.data.pagination.total).toBe(2);
    });

    it("should not return inactive categories", async () => {
      await createCategory();

      await prisma.category.create({
        data: {
          name: "Inactive Honey",
          slug: "inactive-honey",
          isActive: false,
        },
      });

      const response = await request(app).get("/api/categories");

      expect(response.status).toBe(200);
      expect(response.body.data.categories).toHaveLength(1);
      expect(response.body.data.categories[0].slug).toBe("spring-honey");
      expect(response.body.data.pagination.total).toBe(1);
    });

    it("should return the correct pagination metadata", async () => {
      await createCategory();
      await createCategory({
        name: "Mountain Honey",
        slug: "mountain-honey",
      });
      await createCategory({
        name: "Summer Honey",
        slug: "summer-honey",
      });

      const response = await request(app).get("/api/categories?page=2&limit=2");

      expect(response.status).toBe(200);
      expect(response.body.data.categories).toHaveLength(1);
      expect(response.body.data.pagination).toEqual({
        page: 2,
        limit: 2,
        total: 3,
        totalPages: 2,
      });
    });

    it("should reject invalid pagination parameters", async () => {
      const response = await request(app).get(
        "/api/categories?page=0&limit=10",
      );

      expect(response.status).toBe(400);
    });
  });

  describe("GET /api/categories/:id", () => {
    it("should return a category by id", async () => {
      const category = await createCategory();

      const response = await request(app).get(`/api/categories/${category.id}`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe("success");
      expect(response.body.data.category.id).toBe(category.id);
      expect(response.body.data.category.slug).toBe(category.slug);
    });

    it("should return 404 for a non-existing category", async () => {
      const response = await request(app).get(
        "/api/categories/00000000-0000-4000-8000-000000000000",
      );

      expect(response.status).toBe(404);
    });

    it("should not return an inactive category", async () => {
      const category = await createCategory();

      await prisma.category.update({
        where: { id: category.id },
        data: { isActive: false },
      });

      const response = await request(app).get(`/api/categories/${category.id}`);

      expect(response.status).toBe(404);
    });
  });

  describe("POST /api/categories", () => {
    it("should reject requests without authentication", async () => {
      const response = await request(app).post("/api/categories").send({
        name: "Mountain Honey",
        slug: "mountain-honey",
      });

      expect(response.status).toBe(401);
    });

    it("should reject requests from customers", async () => {
      const response = await request(app)
        .post("/api/categories")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({
          name: "Mountain Honey",
          slug: "mountain-honey",
        });

      expect(response.status).toBe(403);
    });

    it("should allow admins to create categories", async () => {
      const response = await request(app)
        .post("/api/categories")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          name: "Mountain Honey",
          slug: "mountain-honey",
          description: "Natural mountain honey",
        });

      expect(response.status).toBe(201);
      expect(response.body.status).toBe("success");
      expect(response.body.data.category.slug).toBe("mountain-honey");
    });

    it("should reject duplicate slugs", async () => {
      await createCategory();

      const response = await request(app)
        .post("/api/categories")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          name: "Another Honey",
          slug: "spring-honey",
        });

      expect(response.status).toBe(409);
    });
  });

  describe("PATCH /api/categories/:id", () => {
    it("should reject requests without authentication", async () => {
      const category = await createCategory();

      const response = await request(app)
        .patch(`/api/categories/${category.id}`)
        .send({ name: "Updated Honey" });

      expect(response.status).toBe(401);
    });

    it("should reject requests from customers", async () => {
      const category = await createCategory();

      const response = await request(app)
        .patch(`/api/categories/${category.id}`)
        .set("Authorization", `Bearer ${customerToken}`)
        .send({ name: "Updated Honey" });

      expect(response.status).toBe(403);
    });

    it("should allow admins to update categories", async () => {
      const category = await createCategory();

      const response = await request(app)
        .patch(`/api/categories/${category.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          name: "Updated Honey",
          description: "Updated description",
        });

      expect(response.status).toBe(200);
      expect(response.body.data.category.name).toBe("Updated Honey");
      expect(response.body.data.category.description).toBe(
        "Updated description",
      );
    });

    it("should reject duplicate slugs", async () => {
      await createCategory();
      const category = await createCategory({
        name: "Mountain Honey",
        slug: "mountain-honey",
      });

      const response = await request(app)
        .patch(`/api/categories/${category.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ slug: "spring-honey" });

      expect(response.status).toBe(409);
    });

    it("should reject updates with no valid fields", async () => {
      const category = await createCategory();

      const response = await request(app)
        .patch(`/api/categories/${category.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({});

      expect(response.status).toBe(400);
    });
  });

  describe("DELETE /api/categories/:id", () => {
    it("should reject requests without authentication", async () => {
      const category = await createCategory();

      const response = await request(app).delete(
        `/api/categories/${category.id}`,
      );

      expect(response.status).toBe(401);
    });

    it("should reject requests from customers", async () => {
      const category = await createCategory();

      const response = await request(app)
        .delete(`/api/categories/${category.id}`)
        .set("Authorization", `Bearer ${customerToken}`);

      expect(response.status).toBe(403);
    });

    it("should allow admins to deactivate categories", async () => {
      const category = await createCategory();

      const response = await request(app)
        .delete(`/api/categories/${category.id}`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe("success");

      const deletedCategory = await prisma.category.findUnique({
        where: { id: category.id },
      });

      expect(deletedCategory).not.toBeNull();
      expect(deletedCategory.isActive).toBe(false);
    });

    it("should return 404 when deleting a non-existing category", async () => {
      const response = await request(app)
        .delete("/api/categories/00000000-0000-4000-8000-000000000000")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(404);
    });

    it("should not allow deleting an already inactive category", async () => {
      const category = await createCategory();

      await prisma.category.update({
        where: { id: category.id },
        data: { isActive: false },
      });

      const response = await request(app)
        .delete(`/api/categories/${category.id}`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(404);
    });
  });
});
