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

module.exports = {
  register,
};
