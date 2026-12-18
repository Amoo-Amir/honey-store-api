const express = require("express");
const authController = require("../controllers/auth.controller");
const authenticateToken = require("../middlewares/auth.middleware");

const router = express.Router();

router.get("/profile", authenticateToken, authController.getProfile);

router.post("/register", authController.register);
router.post("/login", authController.login);
module.exports = router;
