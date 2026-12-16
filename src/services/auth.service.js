const bcrypt = require("bcryptjs");

const userRepository = require("../repositories/user.repository");
const { validateRegisterInput } = require("../validators/auth.validator");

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

module.exports = {
  register,
};
