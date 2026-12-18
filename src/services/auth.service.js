const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const userRepository = require("../repositories/user.repository");
const {
  validateRegisterInput,
  validateLoginInput,
} = require("../validators/auth.validator");
async function register({ phone, password }) {
  const validation = validateRegisterInput({ phone, password });

  if (!validation.isValid) {
    const error = new Error("Validation failed");
    error.statusCode = 400;
    error.details = validation.errors;
    throw error;
  }

  const existingUser = await userRepository.findByPhone(phone);

  if (existingUser) {
    const error = new Error("Phone number is already registered");
    error.statusCode = 409;
    throw error;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await userRepository.createUser({
    phone,
    passwordHash,
  });

  return user;
}

async function login({ phone, password }) {
  const validation = validateLoginInput({ phone, password });

  if (!validation.isValid) {
    const error = new Error("Validation failed");
    error.statusCode = 400;
    error.details = validation.errors;
    throw error;
  }

  const user = await userRepository.findByPhone(phone);

  if (!user) {
    const error = new Error("Invalid phone number or password");
    error.statusCode = 401;
    throw error;
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

  if (!isPasswordValid) {
    const error = new Error("Invalid phone number or password");
    error.statusCode = 401;
    throw error;
  }

  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }

  const token = jwt.sign({ role: user.role }, process.env.JWT_SECRET, {
    subject: user.id,
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

  return {
    token,
    user: {
      id: user.id,
      phone: user.phone,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
  };
}

async function getProfile(userId) {
  const user = await userRepository.findById(userId);

  if (!user) {
    const error = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  return user;
}

module.exports = {
  register,
  login,
  getProfile,
};
