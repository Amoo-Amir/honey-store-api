const fs = require("fs");
const os = require("os");
const path = require("path");
const jwt = require("jsonwebtoken");
const request = require("supertest");

// Keep test uploads separate from development uploads.
const testUploadDir = fs.mkdtempSync(
  path.join(os.tmpdir(), "honey-test-uploads-"),
);
process.env.UPLOAD_DIR = testUploadDir;

const app = require("../src/app");
const prisma = require("../src/config/prisma");

const validPng = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR4nGNgYAAAAAMAASsJTYQAAAAASUVORK5CYII=",
  "base64",
);

async function createProduct() {
  return prisma.product.create({
    data: {
      name: "Natural Honey",
      slug: `natural-honey-${Date.now()}-${Math.random()}`,
      description: "Pure natural honey",
      variants: {
        create: [
          {
            weightGrams: 500,
            price: 250000,
            stockQuantity: 10,
          },
        ],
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

describe("Product Image API", () => {
  let product;
  let adminToken;

  beforeEach(async () => {
    product = await createProduct();
    adminToken = await createAuthToken("ADMIN");
  });

  afterAll(() => {
    fs.rmSync(testUploadDir, { recursive: true, force: true });
  });

  describe("POST /api/products/:id/images", () => {
    it("should reject a request without authentication", async () => {
      const response = await request(app)
        .post(`/api/products/${product.id}/images`)
        .attach("image", validPng, {
          filename: "honey.png",
          contentType: "image/png",
        });

      expect(response.status).toBe(401);
      expect(response.body.message).toBe("Authentication required");
    });

    it("should reject a CUSTOMER user", async () => {
      const customerToken = await createAuthToken("CUSTOMER");

      const response = await request(app)
        .post(`/api/products/${product.id}/images`)
        .set("Authorization", `Bearer ${customerToken}`)
        .attach("image", validPng, {
          filename: "honey.png",
          contentType: "image/png",
        });

      expect(response.status).toBe(403);
      expect(response.body.message).toBe("Admin access required");
    });

    it("should reject a request without an image", async () => {
      const response = await request(app)
        .post(`/api/products/${product.id}/images`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(400);
      expect(response.body.message).toBe("Image file is required");
    });

    it("should reject an unsupported file type", async () => {
      const response = await request(app)
        .post(`/api/products/${product.id}/images`)
        .set("Authorization", `Bearer ${adminToken}`)
        .attach("image", Buffer.from("not an image"), {
          filename: "document.pdf",
          contentType: "application/pdf",
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "Only JPEG, PNG and WebP images are allowed",
      );
    });

    it("should reject invalid image content", async () => {
      const response = await request(app)
        .post(`/api/products/${product.id}/images`)
        .set("Authorization", `Bearer ${adminToken}`)
        .attach("image", Buffer.from("this is not a png image"), {
          filename: "fake.png",
          contentType: "image/png",
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "Invalid image content or file type mismatch",
      );
    });

    it("should reject an image larger than 5 MB", async () => {
      const largeImage = Buffer.concat([
        validPng,
        Buffer.alloc(5 * 1024 * 1024),
      ]);

      const response = await request(app)
        .post(`/api/products/${product.id}/images`)
        .set("Authorization", `Bearer ${adminToken}`)
        .attach("image", largeImage, {
          filename: "large.png",
          contentType: "image/png",
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe("Image size must not exceed 5 MB");
    });

    it("should upload an image and make it primary when it is the first image", async () => {
      const response = await request(app)
        .post(`/api/products/${product.id}/images`)
        .set("Authorization", `Bearer ${adminToken}`)
        .attach("image", validPng, {
          filename: "honey.png",
          contentType: "image/png",
        });

      expect(response.status).toBe(201);
      expect(response.body.status).toBe("success");
      expect(response.body.data.productId).toBe(product.id);
      expect(response.body.data.isPrimary).toBe(true);
      expect(response.body.data.url).toMatch(/^\/uploads\//);

      const savedImage = await prisma.productImage.findUnique({
        where: { id: response.body.data.id },
      });

      expect(savedImage).not.toBeNull();
      expect(
        fs.existsSync(path.join(testUploadDir, savedImage.storageKey)),
      ).toBe(true);
    });

    it("should not make the second uploaded image primary", async () => {
      const firstResponse = await request(app)
        .post(`/api/products/${product.id}/images`)
        .set("Authorization", `Bearer ${adminToken}`)
        .attach("image", validPng, {
          filename: "first.png",
          contentType: "image/png",
        });

      const secondResponse = await request(app)
        .post(`/api/products/${product.id}/images`)
        .set("Authorization", `Bearer ${adminToken}`)
        .attach("image", validPng, {
          filename: "second.png",
          contentType: "image/png",
        });

      expect(firstResponse.status).toBe(201);
      expect(secondResponse.status).toBe(201);
      expect(firstResponse.body.data.isPrimary).toBe(true);
      expect(secondResponse.body.data.isPrimary).toBe(false);
      expect(secondResponse.body.data.sortOrder).toBe(1);
    });
  });
});

describe("Product Image Management", () => {
  let product;
  let adminToken;

  async function uploadImage() {
    const response = await request(app)
      .post(`/api/products/${product.id}/images`)
      .set("Authorization", `Bearer ${adminToken}`)
      .attach("image", validPng, {
        filename: "honey.png",
        contentType: "image/png",
      });

    expect(response.status).toBe(201);
    return response.body.data;
  }

  beforeEach(async () => {
    product = await createProduct();
    adminToken = await createAuthToken("ADMIN");
  });

  describe("PATCH /api/products/:id/images/:imageId", () => {
    it("should update image altText and sortOrder", async () => {
      const image = await uploadImage();

      const response = await request(app)
        .patch(`/api/products/${product.id}/images/${image.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          altText: "Natural honey image",
          sortOrder: 5,
        });

      expect(response.status).toBe(200);
      expect(response.body.data.altText).toBe("Natural honey image");
      expect(response.body.data.sortOrder).toBe(5);

      const updatedImage = await prisma.productImage.findUnique({
        where: { id: image.id },
      });

      expect(updatedImage.altText).toBe("Natural honey image");
      expect(updatedImage.sortOrder).toBe(5);
    });

    it("should reject an invalid altText", async () => {
      const image = await uploadImage();

      const response = await request(app)
        .patch(`/api/products/${product.id}/images/${image.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ altText: 123 });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe("Alt text must be a string");
    });

    it("should reject a negative sortOrder", async () => {
      const image = await uploadImage();

      const response = await request(app)
        .patch(`/api/products/${product.id}/images/${image.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ sortOrder: -1 });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "Sort order must be a non-negative integer",
      );
    });

    it("should reject an empty update", async () => {
      const image = await uploadImage();

      const response = await request(app)
        .patch(`/api/products/${product.id}/images/${image.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "No valid fields provided for update",
      );
    });

    it("should return 404 for an image that does not belong to the product", async () => {
      const response = await request(app)
        .patch(
          `/api/products/${product.id}/images/00000000-0000-4000-8000-000000000000`,
        )
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ altText: "Updated image" });

      expect(response.status).toBe(404);
      expect(response.body.message).toBe("Product image not found");
    });
  });

  describe("PATCH /api/products/:id/images/:imageId/primary", () => {
    it("should set the selected image as primary", async () => {
      const firstImage = await uploadImage();
      const secondImage = await uploadImage();

      const response = await request(app)
        .patch(
          `/api/products/${product.id}/images/${secondImage.id}/primary`,
        )
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.id).toBe(secondImage.id);
      expect(response.body.data.isPrimary).toBe(true);

      const images = await prisma.productImage.findMany({
        where: { productId: product.id },
      });

      expect(images.filter((image) => image.isPrimary)).toHaveLength(1);
      expect(
        images.find((image) => image.id === firstImage.id).isPrimary,
      ).toBe(false);
    });

    it("should return 404 for a non-existing image", async () => {
      const response = await request(app)
        .patch(
          `/api/products/${product.id}/images/00000000-0000-4000-8000-000000000000/primary`,
        )
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(404);
      expect(response.body.message).toBe("Product image not found");
    });
  });

  describe("DELETE /api/products/:id/images/:imageId", () => {
    it("should delete the image and its stored file", async () => {
      const image = await uploadImage();
      const savedImage = await prisma.productImage.findUnique({
        where: { id: image.id },
      });
      const filePath = path.join(testUploadDir, savedImage.storageKey);

      expect(fs.existsSync(filePath)).toBe(true);

      const response = await request(app)
        .delete(`/api/products/${product.id}/images/${image.id}`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe("success");

      const deletedImage = await prisma.productImage.findUnique({
        where: { id: image.id },
      });

      expect(deletedImage).toBeNull();
      expect(fs.existsSync(filePath)).toBe(false);
    });

    it("should promote the next image when the primary image is deleted", async () => {
      const firstImage = await uploadImage();
      const secondImage = await uploadImage();

      const response = await request(app)
        .delete(`/api/products/${product.id}/images/${firstImage.id}`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);

      const remainingImages = await prisma.productImage.findMany({
        where: { productId: product.id },
      });

      expect(remainingImages).toHaveLength(1);
      expect(remainingImages[0].id).toBe(secondImage.id);
      expect(remainingImages[0].isPrimary).toBe(true);
    });

    it("should return 404 when the image does not exist", async () => {
      const response = await request(app)
        .delete(
          `/api/products/${product.id}/images/00000000-0000-4000-8000-000000000000`,
        )
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(404);
      expect(response.body.message).toBe("Product image not found");
    });
  });
});
