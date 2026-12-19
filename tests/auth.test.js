const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../src/app");

const validUser = {
  phone: "09123456789",
  password: "StrongPassword123",
};

async function registerUser(user = validUser) {
  return request(app).post("/api/auth/register").send(user);
}

async function loginUser(user = validUser) {
  return request(app).post("/api/auth/login").send(user);
}

describe("Authentication API", () => {
  describe("POST /api/auth/register", () => {
    it("should register a new user successfully", async () => {
      const response = await registerUser();

      expect(response.status).toBe(201);
      expect(response.body.status).toBe("success");
      expect(response.body.data.user.phone).toBe(validUser.phone);
      expect(response.body.data.user.role).toBe("CUSTOMER");
      expect(response.body.data.user).not.toHaveProperty("passwordHash");
    });

    it("should reject an invalid phone number", async () => {
      const response = await registerUser({
        phone: "123456789",
        password: validUser.password,
      });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe("error");
      expect(response.body.errors).toHaveProperty("phone");
    });

    it("should reject a missing phone number", async () => {
      const response = await registerUser({
        password: validUser.password,
      });

      expect(response.status).toBe(400);
      expect(response.body.errors).toHaveProperty("phone");
    });

    it("should reject a short password", async () => {
      const response = await registerUser({
        phone: validUser.phone,
        password: "1234567",
      });

      expect(response.status).toBe(400);
      expect(response.body.errors).toHaveProperty("password");
    });

    it("should reject a missing password", async () => {
      const response = await registerUser({
        phone: validUser.phone,
      });

      expect(response.status).toBe(400);
      expect(response.body.errors).toHaveProperty("password");
    });

    it("should reject duplicate phone numbers", async () => {
      await registerUser();

      const response = await registerUser();

      expect(response.status).toBe(409);
      expect(response.body.message).toBe("Phone number is already registered");
    });
  });

  describe("POST /api/auth/login", () => {
    beforeEach(async () => {
      await registerUser();
    });

    it("should login successfully with valid credentials", async () => {
      const response = await loginUser();

      expect(response.status).toBe(200);
      expect(response.body.status).toBe("success");
      expect(response.body.data.token).toBeDefined();
      expect(response.body.data.user.phone).toBe(validUser.phone);

      const decoded = jwt.verify(
        response.body.data.token,
        process.env.JWT_SECRET,
      );

      expect(decoded.sub).toBe(response.body.data.user.id);
      expect(decoded.role).toBe("CUSTOMER");
    });

    it("should reject an incorrect password", async () => {
      const response = await loginUser({
        phone: validUser.phone,
        password: "WrongPassword123",
      });

      expect(response.status).toBe(401);
      expect(response.body.message).toBe("Invalid phone number or password");
    });

    it("should reject an unregistered phone number", async () => {
      const response = await loginUser({
        phone: "09999999999",
        password: validUser.password,
      });

      expect(response.status).toBe(401);
    });

    it("should reject an invalid phone number", async () => {
      const response = await loginUser({
        phone: "123456789",
        password: validUser.password,
      });

      expect(response.status).toBe(400);
      expect(response.body.errors).toHaveProperty("phone");
    });

    it("should reject a missing password", async () => {
      const response = await loginUser({
        phone: validUser.phone,
      });

      expect(response.status).toBe(400);
      expect(response.body.errors).toHaveProperty("password");
    });
  });

  describe("GET /api/auth/profile", () => {
    let token;
    let userId;

    beforeEach(async () => {
      await registerUser();

      const loginResponse = await loginUser();

      token = loginResponse.body.data.token;
      userId = loginResponse.body.data.user.id;
    });

    it("should return the authenticated user's profile", async () => {
      const response = await request(app)
        .get("/api/auth/profile")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe("success");
      expect(response.body.data.user.id).toBe(userId);
      expect(response.body.data.user.phone).toBe(validUser.phone);
      expect(response.body.data.user).not.toHaveProperty("passwordHash");
    });

    it("should reject a request without a token", async () => {
      const response = await request(app).get("/api/auth/profile");

      expect(response.status).toBe(401);
      expect(response.body.message).toBe("Authentication required");
    });

    it("should reject an invalid token", async () => {
      const response = await request(app)
        .get("/api/auth/profile")
        .set("Authorization", "Bearer invalid-token");

      expect(response.status).toBe(401);
      expect(response.body.message).toBe("Invalid or expired token");
    });

    it("should reject an expired token", async () => {
      const expiredToken = jwt.sign(
        { role: "CUSTOMER" },
        process.env.JWT_SECRET,
        {
          subject: userId,
          expiresIn: "-1s",
        },
      );

      const response = await request(app)
        .get("/api/auth/profile")
        .set("Authorization", `Bearer ${expiredToken}`);

      expect(response.status).toBe(401);
      expect(response.body.message).toBe("Invalid or expired token");
    });

    it("should return 404 when the authenticated user no longer exists", async () => {
      const tokenForDeletedUser = jwt.sign(
        { role: "CUSTOMER" },
        process.env.JWT_SECRET,
        {
          subject: "00000000-0000-4000-8000-000000000000",
          expiresIn: "1h",
        },
      );

      const response = await request(app)
        .get("/api/auth/profile")
        .set("Authorization", `Bearer ${tokenForDeletedUser}`);

      expect(response.status).toBe(404);
      expect(response.body.message).toBe("User not found");
    });
  });
});
