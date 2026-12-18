const authService = require("../services/auth.service");

async function register(req, res, next) {
  try {
    const { phone, password } = req.body;

    const user = await authService.register({
      phone,
      password,
    });

    return res.status(201).json({
      status: "success",
      message: "User registered successfully",
      data: {
        user,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const { phone, password } = req.body;

    const result = await authService.login({
      phone,
      password,
    });

    return res.status(200).json({
      status: "success",
      message: "Login successful",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getProfile(req, res, next) {
  try {
    const user = await authService.getProfile(req.user.sub);

    return res.status(200).json({
      status: "success",
      message: "Profile retrieved successfully",
      data: {
        user,
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  register,
  login,
  getProfile,
};
