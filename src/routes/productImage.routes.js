
const express = require("express");

const router = express.Router();

const productImageController = require("../controllers/productImage.controller");
const authenticateToken = require("../middlewares/auth.middleware");
const requireAdmin = require("../middlewares/requireAdmin.middleware");
const uploadImage = require("../middlewares/upload.middleware");

router.use(authenticateToken, requireAdmin);

router.post(
  "/:id/images",
  uploadImage,
  productImageController.uploadImage
);

router.delete(
  "/:id/images/:imageId",
  productImageController.deleteImage
);

router.patch(
  "/:id/images/:imageId",
  productImageController.updateImage
);

router.patch(
  "/:id/images/:imageId/primary",
  productImageController.setPrimaryImage
);

module.exports = router;
