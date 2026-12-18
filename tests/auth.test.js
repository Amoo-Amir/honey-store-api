const request = require("supertest");
const app = require("../src/app");

describe("Authentication API", () => {
  describe("POST /api/auth/register", () => {
    it("should register a new user successfully", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          phone: "09123456789",
          password: "StrongPassword123",
        });

      expect(response.status).toBe(201);
      expect(response.body.status).toBe("success");
      expect(response.body.data.user.phone).toBe("09123456789");
      expect(response.body.data.user).not.toHaveProperty("passwordHash");
    });
  });
});
