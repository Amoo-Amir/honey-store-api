const jwt = require("jsonwebtoken");

const authenticateToken = require("../src/middlewares/auth.middleware");
const requireAdmin = require("../src/middlewares/requireAdmin.middleware");
const errorHandler = require("../src/middlewares/error.middleware");

function createMocks() {
  const req = {
    headers: {},
  };

  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };

  const next = jest.fn();

  return { req, res, next };
}

describe("Authentication Middleware", () => {
  it("should reject a request without authorization header", () => {
    const { req, res, next } = createMocks();

    authenticateToken(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      status: "error",
      message: "Authentication required",
    });
    expect(next).not.toHaveBeenCalled();
  });

  it("should reject an invalid authorization format", () => {
    const { req, res, next } = createMocks();

    req.headers.authorization = "Basic abc123";

    authenticateToken(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("should reject a token without subject", () => {
    const { req, res, next } = createMocks();

    const token = jwt.sign({ role: "CUSTOMER" }, process.env.JWT_SECRET, {
      expiresIn: "1h",
    });

    req.headers.authorization = `Bearer ${token}`;

    authenticateToken(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      status: "error",
      message: "Invalid token",
    });
    expect(next).not.toHaveBeenCalled();
  });

  it("should authenticate a valid token", () => {
    const { req, res, next } = createMocks();

    const token = jwt.sign({ role: "CUSTOMER" }, process.env.JWT_SECRET, {
      subject: "test-user-id",
      expiresIn: "1h",
    });

    req.headers.authorization = `Bearer ${token}`;

    authenticateToken(req, res, next);

    expect(req.user).toEqual({
      sub: "test-user-id",
      role: "CUSTOMER",
    });
    expect(next).toHaveBeenCalledTimes(1);
  });
});

describe("Require Admin Middleware", () => {
  it("should reject a request without an authenticated user", () => {
    const { req, res, next } = createMocks();

    requireAdmin(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("should reject a CUSTOMER user", () => {
    const { req, res, next } = createMocks();

    req.user = { role: "CUSTOMER" };

    requireAdmin(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it("should allow an ADMIN user", () => {
    const { req, res, next } = createMocks();

    req.user = { role: "ADMIN" };

    requireAdmin(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
  });
});

describe("Error Middleware", () => {
  it("should return a client error with details", () => {
    const { req, res, next } = createMocks();

    const error = new Error("Validation failed");
    error.statusCode = 400;
    error.details = {
      phone: "Invalid phone number",
    };

    errorHandler(error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      status: "error",
      message: "Validation failed",
      errors: {
        phone: "Invalid phone number",
      },
    });
  });

  it("should hide internal error details for server errors", () => {
    const { req, res, next } = createMocks();

    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

    const error = new Error("Database password leaked");

    errorHandler(error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      status: "error",
      message: "Internal server error",
    });
    expect(errorSpy).toHaveBeenCalledWith(error);

    errorSpy.mockRestore();
  });
});
