const PHONE_REGEX = /^09\d{9}$/;

function validateRegisterInput({ phone, password } = {}) {
  const errors = {};

  if (!phone) {
    errors.phone = "Phone number is required";
  } else if (typeof phone !== "string" || !PHONE_REGEX.test(phone)) {
    errors.phone = "Phone number must be a valid Iranian mobile number";
  }

  if (!password) {
    errors.password = "Password is required";
  } else if (typeof password !== "string") {
    errors.password = "Password must be a string";
  } else {
    if (password.length < 8) {
      errors.password = "Password must be at least 8 characters long";
    } else if (Buffer.byteLength(password, "utf8") > 72) {
      errors.password = "Password must not exceed 72 bytes";
    }
  }

  if (Object.keys(errors).length > 0) {
    return {
      isValid: false,
      errors,
    };
  }

  return {
    isValid: true,
    errors: null,
  };
}

function validateLoginInput({ phone, password } = {}) {
  const errors = {};

  if (!phone) {
    errors.phone = "Phone number is required";
  } else if (typeof phone !== "string" || !PHONE_REGEX.test(phone)) {
    errors.phone = "Phone number must be a valid Iranian mobile number";
  }

  if (!password) {
    errors.password = "Password is required";
  } else if (typeof password !== "string") {
    errors.password = "Password must be a string";
  }

  if (Object.keys(errors).length > 0) {
    return {
      isValid: false,
      errors,
    };
  }

  return {
    isValid: true,
    errors: null,
  };
}

module.exports = {
  validateRegisterInput,
  validateLoginInput,
};
