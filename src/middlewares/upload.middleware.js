const multer = require("multer");

const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp"];

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },

  fileFilter: (req, file, callback) => {
    if (!allowedMimeTypes.includes(file.mimetype)) {
      const error = new Error("Only JPEG, PNG and WebP images are allowed");

      error.statusCode = 400;
      return callback(error);
    }

    callback(null, true);
  },
});

function detectImageMimeType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null;
  }

  // JPEG
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG
  if (
    buffer
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return "image/png";
  }

  // WebP
  if (
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}

function uploadImage(req, res, next) {
  upload.single("image")(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      error.statusCode = 400;

      if (error.code === "LIMIT_FILE_SIZE") {
        error.message = "Image size must not exceed 5 MB";
      }

      if (error.code === "LIMIT_UNEXPECTED_FILE") {
        error.message = "Only one image is allowed";
      }

      return next(error);
    }

    if (error) {
      return next(error);
    }

    if (!req.file) {
      const missingFileError = new Error("Image file is required");
      missingFileError.statusCode = 400;
      return next(missingFileError);
    }

    const detectedMimeType = detectImageMimeType(req.file.buffer);

    if (!detectedMimeType || detectedMimeType !== req.file.mimetype) {
      const invalidImageError = new Error(
        "Invalid image content or file type mismatch",
      );

      invalidImageError.statusCode = 400;
      return next(invalidImageError);
    }

    req.file.detectedMimeType = detectedMimeType;

    next();
  });
}

module.exports = uploadImage;
