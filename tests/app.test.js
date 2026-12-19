const request = require("supertest");
const app = require("../src/app");
const prisma = require("../src/config/prisma");

describe("Application", () => {
  describe("GET /api/health", () => {
    it("should return API and database health status", async () => {
      const response = await request(app).get("/api/health");

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        status: "ok",
        message: "Honey Store API is running",
        database: "connected",
      });
    });

    it("should return 503 when database connection fails", async () => {
      const queryRawSpy = jest
        .spyOn(prisma, "$queryRaw")
        .mockRejectedValueOnce(new Error("Database unavailable"));

      const response = await request(app).get("/api/health");

      expect(response.status).toBe(503);
      expect(response.body).toEqual({
        status: "error",
        message: "Database connection failed",
        database: "disconnected",
      });

      queryRawSpy.mockRestore();
    });
  });

  describe("404 Not Found", () => {
    it("should return 404 for an unknown route", async () => {
      const response = await request(app).get("/api/unknown-route");

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        status: "error",
        message: "Route not found",
      });
    });
  });
});
