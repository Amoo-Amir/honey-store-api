const express = require("express");
const productController = require("../controllers/product.controller");
const authenticateToken = require("../middlewares/auth.middleware");
const requireAdmin = require("../middlewares/requireAdmin.middleware");

const router = express.Router();

// Public routes
router.get("/", productController.getProducts);
router.get("/:id", productController.getProductById);

// Admin routes
router.post(
  "/",
  authenticateToken,
  requireAdmin,
  productController.createProduct,
);

router.patch(
  "/:id",
  authenticateToken,
  requireAdmin,
  productController.updateProduct,
);

router.delete(
  "/:id",
  authenticateToken,
  requireAdmin,
  productController.deleteProduct,
);

module.exports = router;
