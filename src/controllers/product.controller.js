const productService = require("../services/product.service");

async function getProducts(req, res) {
  const result = await productService.getProducts(req.query);

  return res.status(200).json({
    status: "success",
    data: result,
  });
}

async function getProductById(req, res) {
  const product = await productService.getProductById(req.params.id);

  return res.status(200).json({
    status: "success",
    data: {
      product,
    },
  });
}

async function createProduct(req, res) {
  const product = await productService.createProduct(req.body || {});

  return res.status(201).json({
    status: "success",
    message: "Product created successfully",
    data: {
      product,
    },
  });
}

async function updateProduct(req, res) {
  const product = await productService.updateProduct(
    req.params.id,
    req.body || {},
  );

  return res.status(200).json({
    status: "success",
    message: "Product updated successfully",
    data: {
      product,
    },
  });
}

async function deleteProduct(req, res) {
  await productService.deleteProduct(req.params.id);

  return res.status(200).json({
    status: "success",
    message: "Product deactivated successfully",
  });
}

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
