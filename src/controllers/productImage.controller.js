
const productImageService = require("../services/productImage.service");

async function uploadImage(req, res, next) {
  try {
    const image = await productImageService.uploadProductImage(
      req.params.id,
      req.file
    );

    res.status(201).json({
      status: "success",
      message: "Product image uploaded successfully",
      data: image,
    });
  } catch (error) {
    next(error);
  }
}

async function deleteImage(req, res, next) {
  try {
    const result = await productImageService.deleteProductImage(
      req.params.id,
      req.params.imageId
    );

    res.status(200).json({
      status: "success",
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

async function updateImage(req, res, next) {
  try {
    const image = await productImageService.updateProductImage(
      req.params.id,
      req.params.imageId,
      req.body
    );

    res.status(200).json({
      status: "success",
      message: "Product image updated successfully",
      data: image,
    });
  } catch (error) {
    next(error);
  }
}

async function setPrimaryImage(req, res, next) {
  try {
    const image = await productImageService.setPrimaryImage(
      req.params.id,
      req.params.imageId
    );

    res.status(200).json({
      status: "success",
      message: "Primary image updated successfully",
      data: image,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  uploadImage,
  deleteImage,
  updateImage,
  setPrimaryImage,
};
