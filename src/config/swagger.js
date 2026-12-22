const swaggerJsdoc = require("swagger-jsdoc");

const options = {
  definition: {
    openapi: "3.0.3",

    info: {
      title: "Honey Store API",
      version: "1.0.0",
      description:
        "API documentation for Honey Store backend. " +
        "Public endpoints provide product catalog access. " +
        "Admin endpoints require JWT authentication.",
    },

    servers: [
      {
        url: "http://localhost:3000",
        description: "Local development server",
      },
    ],

    tags: [
      { name: "Health", description: "API health status" },
      { name: "Authentication", description: "Register, login and profile" },
      { name: "Products", description: "Product catalog management" },
      { name: "Product Images", description: "Product image management" },
    ],

    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Enter the JWT token returned by the login endpoint.",
        },
      },

      schemas: {
        Error: {
          type: "object",
          properties: {
            status: { type: "string", example: "error" },
            message: { type: "string", example: "Validation failed" },
            errors: {
              type: "object",
              additionalProperties: { type: "string" },
            },
          },
        },

        User: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            phone: { type: "string", example: "09123456789" },
            role: {
              type: "string",
              enum: ["CUSTOMER", "ADMIN"],
            },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },

        VariantInput: {
          type: "object",
          required: ["weightGrams", "price"],
          properties: {
            weightGrams: {
              type: "integer",
              minimum: 1,
              example: 500,
            },
            price: {
              type: "integer",
              minimum: 1,
              example: 450000,
              description: "Price in the project's configured currency unit.",
            },
            stockQuantity: {
              type: "integer",
              minimum: 0,
              default: 0,
              example: 20,
            },
            sku: {
              type: "string",
              nullable: true,
              example: "HONEY-500",
            },
          },
        },

        Variant: {
          allOf: [
            { $ref: "#/components/schemas/VariantInput" },
            {
              type: "object",
              properties: {
                id: { type: "string", format: "uuid" },
                productId: { type: "string", format: "uuid" },
                isActive: { type: "boolean" },
                createdAt: { type: "string", format: "date-time" },
                updatedAt: { type: "string", format: "date-time" },
              },
            },
          ],
        },

        ProductImage: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            productId: { type: "string", format: "uuid" },
            storageKey: { type: "string" },
            url: {
              type: "string",
              example: "/uploads/example.jpg",
              description: "Relative URL; prepend the API origin to display it.",
            },
            altText: { type: "string", nullable: true },
            sortOrder: { type: "integer" },
            isPrimary: { type: "boolean" },
            createdAt: { type: "string", format: "date-time" },
          },
        },

        Product: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            name: { type: "string", example: "عسل طبیعی گون" },
            slug: { type: "string", example: "natural-gavan-honey" },
            description: {
              type: "string",
              nullable: true,
            },
            isActive: { type: "boolean" },
            variants: {
              type: "array",
              items: { $ref: "#/components/schemas/Variant" },
            },
            images: {
              type: "array",
              items: { $ref: "#/components/schemas/ProductImage" },
            },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
      },
    },

    paths: {
      "/api/health": {
        get: {
          tags: ["Health"],
          summary: "Check API and database health",
          responses: {
            200: {
              description: "API and database are available",
              content: {
                "application/json": {
                  example: {
                    status: "ok",
                    message: "Honey Store API is running",
                    database: "connected",
                  },
                },
              },
            },
            503: {
              description: "Database connection failed",
            },
          },
        },
      },

      "/api/auth/register": {
        post: {
          tags: ["Authentication"],
          summary: "Register a new customer",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                example: {
                  phone: "09123456789",
                  password: "StrongPassword123",
                },
              },
            },
          },
          responses: {
            201: {
              description: "User registered",
              content: {
                "application/json": {
                  example: {
                    status: "success",
                    message: "User registered successfully",
                    data: {
                      user: {
                        id: "uuid",
                        phone: "09123456789",
                        role: "CUSTOMER",
                      },
                    },
                  },
                },
              },
            },
            400: { description: "Invalid input" },
            409: { description: "Phone number already registered" },
          },
        },
      },

      "/api/auth/login": {
        post: {
          tags: ["Authentication"],
          summary: "Login with phone and password",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                example: {
                  phone: "09123456789",
                  password: "StrongPassword123",
                },
              },
            },
          },
          responses: {
            200: {
              description: "Login successful",
              content: {
                "application/json": {
                  example: {
                    status: "success",
                    message: "Login successful",
                    data: {
                      token: "JWT_TOKEN",
                      user: {
                        id: "uuid",
                        phone: "09123456789",
                        role: "CUSTOMER",
                      },
                    },
                  },
                },
              },
            },
            400: { description: "Invalid input" },
            401: { description: "Invalid credentials" },
          },
        },
      },

      "/api/auth/profile": {
        get: {
          tags: ["Authentication"],
          summary: "Get authenticated user's profile",
          security: [{ bearerAuth: [] }],
          responses: {
            200: {
              description: "Profile retrieved",
              content: {
                "application/json": {
                  example: {
                    status: "success",
                    message: "Profile retrieved successfully",
                    data: {
                      user: {
                        id: "uuid",
                        phone: "09123456789",
                        role: "CUSTOMER",
                      },
                    },
                  },
                },
              },
            },
            401: { description: "Authentication required or invalid token" },
            404: { description: "User not found" },
          },
        },
      },

      "/api/products": {
        get: {
          tags: ["Products"],
          summary: "Get active products",
          parameters: [
            {
              name: "page",
              in: "query",
              schema: { type: "integer", minimum: 1, default: 1 },
            },
            {
              name: "limit",
              in: "query",
              schema: { type: "integer", minimum: 1, maximum: 50, default: 10 },
            },
          ],
          responses: {
            200: {
              description: "Product list",
              content: {
                "application/json": {
                  example: {
                    status: "success",
                    data: {
                      products: [],
                      pagination: {
                        page: 1,
                        limit: 10,
                        total: 0,
                        totalPages: 0,
                      },
                    },
                  },
                },
              },
            },
            400: { description: "Invalid pagination parameters" },
          },
        },

        post: {
          tags: ["Products"],
          summary: "Create a product (Admin)",
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                example: {
                  name: "عسل طبیعی گون",
                  slug: "natural-gavan-honey",
                  description: "عسل طبیعی گون",
                  variants: [
                    {
                      weightGrams: 500,
                      price: 450000,
                      stockQuantity: 20,
                      sku: "GAVAN-500",
                    },
                  ],
                },
              },
            },
          },
          responses: {
            201: { description: "Product created" },
            400: { description: "Invalid product data" },
            401: { description: "Authentication required" },
            403: { description: "Admin access required" },
            409: { description: "Product slug already exists" },
          },
        },
      },

      "/api/products/{id}": {
        get: {
          tags: ["Products"],
          summary: "Get product details",
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string", format: "uuid" },
            },
          ],
          responses: {
            200: { description: "Product details" },
            404: { description: "Product not found" },
          },
        },

        patch: {
          tags: ["Products"],
          summary: "Update product (Admin)",
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string", format: "uuid" },
            },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                example: {
                  name: "Updated honey name",
                  description: "Updated description",
                },
              },
            },
          },
          responses: {
            200: { description: "Product updated" },
            400: { description: "Invalid update data" },
            401: { description: "Authentication required" },
            403: { description: "Admin access required" },
            404: { description: "Product not found" },
            409: { description: "Product slug already exists" },
          },
        },

        delete: {
          tags: ["Products"],
          summary: "Deactivate product (Admin)",
          description: "This endpoint deactivates the product; it does not permanently delete it.",
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string", format: "uuid" },
            },
          ],
          responses: {
            200: { description: "Product deactivated" },
            401: { description: "Authentication required" },
            403: { description: "Admin access required" },
            404: { description: "Product not found" },
          },
        },
      },

      "/api/products/{id}/images": {
        post: {
          tags: ["Product Images"],
          summary: "Upload product image (Admin)",
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string", format: "uuid" },
            },
          ],
          requestBody: {
            required: true,
            content: {
              "multipart/form-data": {
                schema: {
                  type: "object",
                  required: ["image"],
                  properties: {
                    image: {
                      type: "string",
                      format: "binary",
                      description: "JPEG, PNG or WebP; maximum size 5 MB.",
                    },
                  },
                },
              },
            },
          },
          responses: {
            201: { description: "Image uploaded" },
            400: { description: "Invalid image or file too large" },
            401: { description: "Authentication required" },
            403: { description: "Admin access required" },
            404: { description: "Product not found" },
          },
        },
      },

      "/api/products/{id}/images/{imageId}": {
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
          {
            name: "imageId",
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
        ],

        delete: {
          tags: ["Product Images"],
          summary: "Delete product image (Admin)",
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: "Image deleted" },
            401: { description: "Authentication required" },
            403: { description: "Admin access required" },
            404: { description: "Image not found" },
          },
        },

        patch: {
          tags: ["Product Images"],
          summary: "Update image metadata (Admin)",
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                example: {
                  altText: "Honey jar",
                  sortOrder: 1,
                },
              },
            },
          },
          responses: {
            200: { description: "Image updated" },
            400: { description: "Invalid image metadata" },
            401: { description: "Authentication required" },
            403: { description: "Admin access required" },
            404: { description: "Image not found" },
          },
        },
      },

      "/api/products/{id}/images/{imageId}/primary": {
        patch: {
          tags: ["Product Images"],
          summary: "Set primary product image (Admin)",
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string", format: "uuid" },
            },
            {
              name: "imageId",
              in: "path",
              required: true,
              schema: { type: "string", format: "uuid" },
            },
          ],
          responses: {
            200: { description: "Primary image updated" },
            401: { description: "Authentication required" },
            403: { description: "Admin access required" },
            404: { description: "Image not found" },
          },
        },
      },
    },
  },

  apis: [],
};

module.exports = swaggerJsdoc(options);
