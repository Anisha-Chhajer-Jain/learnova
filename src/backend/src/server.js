require("dotenv").config();
const mongoose = require("mongoose");
const app = require("./app");

function validateEnvironment() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is required. Copy src/backend/.env.example to src/backend/.env and configure MongoDB.");
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be set to a random value of at least 32 characters.");
  }
}

async function startServer() {
  validateEnvironment();
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });

  const port = Number(process.env.PORT) || 5000;
  const server = app.listen(port, () => {
    console.log(`CampusMate API listening on port ${port}.`);
  });

  async function stop(signal) {
    console.log(`${signal} received. Closing CampusMate API.`);
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  }

  process.once("SIGINT", () => stop("SIGINT"));
  process.once("SIGTERM", () => stop("SIGTERM"));
  return server;
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error("Could not start CampusMate API:", error.message);
    process.exitCode = 1;
  });
}

module.exports = { startServer, validateEnvironment };
