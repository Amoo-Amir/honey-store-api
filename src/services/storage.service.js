const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads");

async function ensureUploadDirectory() {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
}

async function saveFile(buffer, extension) {
  if (!Buffer.isBuffer(buffer)) {
    throw new Error("File buffer is required");
  }

  const allowedExtensions = [".jpg", ".jpeg", ".png", ".webp"];

  if (!allowedExtensions.includes(extension)) {
    throw new Error("Unsupported file extension");
  }

  await ensureUploadDirectory();

  const filename = `${crypto.randomUUID()}${extension}`;
  const filePath = path.join(UPLOAD_DIR, filename);

  await fs.writeFile(filePath, buffer, { flag: "wx" });

  return filename;
}

async function deleteFile(filename) {
  if (
    typeof filename !== "string" ||
    filename !== path.basename(filename)
  ) {
    throw new Error("Invalid filename");
  }

  const filePath = path.join(UPLOAD_DIR, filename);

  try {
    await fs.unlink(filePath);
  } catch (error) {
    if (error.code === "ENOENT") {
      return;
    }

    throw error;
  }
}

module.exports = {
  ensureUploadDirectory,
  saveFile,
  deleteFile,
};
