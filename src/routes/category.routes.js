const express = require("express");

const categoryController = require("../controllers/category.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const requireAdmin = require("../middlewares/requireAdmin.middleware");

const router = express.Router();

// Public routes
router.get("/", categoryController.getCategories);
router.get("/:id", categoryController.getCategoryById);

// Admin routes
router.post(
  "/",
  authMiddleware,
  requireAdmin,
  categoryController.createCategory,
);

router.patch(
  "/:id",
  authMiddleware,
  requireAdmin,
  categoryController.updateCategory,
);

router.delete(
  "/:id",
  authMiddleware,
  requireAdmin,
  categoryController.deleteCategory,
);

module.exports = router;
