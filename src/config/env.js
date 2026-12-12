import { configDotenv } from "dotenv";
configDotenv({ path: ".env" });

if (!process.env.DB_PASSWORD || !process.env.DB_USER) {
  throw new Error("DATABASE credentials are not defined in the environment variables");
}

const env = {
  PORT: Number(process.env.PORT) || 3000,
  JWT_SECRET: process.env.JWT_SECRET,
  SMTP_USER: process.env.SMTP_USER,
  SMTP_PASS: process.env.SMTP_PASS,
  DATABASE_URL: `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@cluster0.avswviw.mongodb.net/auth-db`,
};

export default env;