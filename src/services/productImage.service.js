const prisma = require("../config/prisma");
const productRepository = require("../repositories/product.repository");
const imageRepository = require("../repositories/productImage.repository");
const storageService = require("./storage.service");
const { formatImage } = require("../utils/imageFormatter");

function createError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}


async function uploadProductImage(productId, file) {
  if (!file || !Buffer.isBuffer(file.buffer)) {
    throw createError("Image file is required", 400);
  }

  const product = await productRepository.findById(productId);

  if (!product) {
    throw createError("Product not found", 404);
  }

  const extensionByMimeType = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
  };

  const extension = extensionByMimeType[file.detectedMimeType];

  if (!extension) {
    throw createError("Unsupported image type", 400);
  }

  const existingImages = await imageRepository.findAllByProductId(productId);

  const filename = await storageService.saveFile(file.buffer, extension);

  try {
    const image = await imageRepository.create({
      productId,
      storageKey: filename,
      altText: null,
      sortOrder: existingImages.length,
      isPrimary: existingImages.length === 0,
    });

    return formatImage(image);
  } catch (error) {
    await storageService.deleteFile(filename);
    throw error;
  }
}

async function deleteProductImage(productId, imageId) {
  const image = await imageRepository.findById(productId, imageId);

  if (!image) {
    throw createError("Product image not found", 404);
  }

  await prisma.$transaction(async (tx) => {
    await tx.productImage.delete({
      where: { id: imageId },
    });

    if (image.isPrimary) {
      const nextImage = await tx.productImage.findFirst({
        where: { productId },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      });

      if (nextImage) {
        await tx.productImage.update({
          where: { id: nextImage.id },
          data: { isPrimary: true },
        });
      }
    }
  });

  await storageService.deleteFile(image.storageKey);

  return { message: "Product image deleted successfully" };
}

async function updateProductImage(productId, imageId, data) {
  const image = await imageRepository.findById(productId, imageId);

  if (!image) {
    throw createError("Product image not found", 404);
  }

  const updateData = {};

  if (data.altText !== undefined) {
    if (typeof data.altText !== "string") {
      throw createError("Alt text must be a string", 400);
    }

    updateData.altText = data.altText.trim() || null;
  }

  if (data.sortOrder !== undefined) {
    if (!Number.isInteger(data.sortOrder) || data.sortOrder < 0) {
      throw createError("Sort order must be a non-negative integer", 400);
    }

    updateData.sortOrder = data.sortOrder;
  }

  if (Object.keys(updateData).length === 0) {
    throw createError("No valid fields provided for update", 400);
  }

  const updatedImage = await imageRepository.update(imageId, updateData);

  return formatImage(updatedImage);
}

async function setPrimaryImage(productId, imageId) {
  const image = await imageRepository.setPrimary(productId, imageId);

  if (!image) {
    throw createError("Product image not found", 404);
  }

  return formatImage(image);
}

module.exports = {
  uploadProductImage,
  deleteProductImage,
  updateProductImage,
  setPrimaryImage,
};
