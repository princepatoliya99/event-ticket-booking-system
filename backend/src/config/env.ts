import dotenv from "dotenv";
dotenv.config();
export const env = {
  port: process.env.PORT || "5000",
  mongoUri: process.env.MONGODB_URI || "",
  jwtSecret: process.env.JWT_SECRET || "dev-only-change-me-long-random-secret-please-replace",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "24h",
};
