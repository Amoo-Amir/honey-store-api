require("dotenv").config();

const app = require("./app");
const prisma = require("./config/prisma");

const PORT = process.env.PORT || 3000;

const storageService = require("./services/storage.service");

async function startServer() {
  try {
    await prisma.$connect();

    console.log("Database connected successfully");

    await storageService.ensureUploadDirectory();

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();
