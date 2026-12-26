const express = require("express");
const cartController = require("../controllers/cart.controller");
const authenticateToken = require("../middlewares/auth.middleware");

const router = express.Router();

router.use(authenticateToken);

router.get("/", cartController.getCart);

router.post("/items", cartController.addItem);

router.patch("/items/:itemId", cartController.updateItem);

router.delete("/items/:itemId", cartController.removeItem);

router.delete("/", cartController.clearCart);

module.exports = router;
