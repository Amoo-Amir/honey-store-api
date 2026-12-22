function formatImage(image) {
  return {
    ...image,
    url: `/uploads/${image.storageKey}`,
  };
}

function formatProduct(product) {
  return {
    ...product,
    images: (product.images || []).map(formatImage),
  };
}

module.exports = {
  formatImage,
  formatProduct,
};
