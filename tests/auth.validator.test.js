const {
  validateRegisterInput,
  validateLoginInput,
} = require("../src/validators/auth.validator");

describe("Auth Validator", () => {
  describe("validateRegisterInput", () => {
    it("should accept valid registration data", () => {
      const result = validateRegisterInput({
        phone: "09123456789",
        password: "password123",
      });

      expect(result.isValid).toBe(true);
      expect(result.errors).toBeNull();
    });

    it("should reject a missing phone number", () => {
      const result = validateRegisterInput({
        password: "password123",
      });

      expect(result.isValid).toBe(false);
      expect(result.errors.phone).toBe("Phone number is required");
    });

    it("should reject a non-string phone number", () => {
      const result = validateRegisterInput({
        phone: 9123456789,
        password: "password123",
      });

      expect(result.errors.phone).toBe(
        "Phone number must be a valid Iranian mobile number",
      );
    });

    it("should reject a missing password", () => {
      const result = validateRegisterInput({
        phone: "09123456789",
      });

      expect(result.errors.password).toBe("Password is required");
    });

    it("should reject a non-string password", () => {
      const result = validateRegisterInput({
        phone: "09123456789",
        password: 12345678,
      });

      expect(result.errors.password).toBe("Password must be a string");
    });

    it("should reject a password shorter than 8 characters", () => {
      const result = validateRegisterInput({
        phone: "09123456789",
        password: "1234567",
      });

      expect(result.errors.password).toBe(
        "Password must be at least 8 characters long",
      );
    });

    it("should reject a password exceeding 72 bytes", () => {
      const result = validateRegisterInput({
        phone: "09123456789",
        password: "a".repeat(73),
      });

      expect(result.errors.password).toBe("Password must not exceed 72 bytes");
    });
  });

  describe("validateLoginInput", () => {
    it("should accept valid login data", () => {
      const result = validateLoginInput({
        phone: "09123456789",
        password: "password123",
      });

      expect(result.isValid).toBe(true);
      expect(result.errors).toBeNull();
    });

    it("should reject a missing phone number", () => {
      const result = validateLoginInput({
        password: "password123",
      });

      expect(result.errors.phone).toBe("Phone number is required");
    });

    it("should reject a missing password", () => {
      const result = validateLoginInput({
        phone: "09123456789",
      });

      expect(result.errors.password).toBe("Password is required");
    });

    it("should reject a non-string password", () => {
      const result = validateLoginInput({
        phone: "09123456789",
        password: 12345678,
      });

      expect(result.errors.password).toBe("Password must be a string");
    });
  });
});
