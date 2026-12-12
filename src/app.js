import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import authRouter from "./routes/auth.route.js"
import { notFound, errorHandler } from "./middleware/errorhandler.middleware.js";

dotenv.config();

const app = express();
app.use(cookieParser());
app.use(express.json());
app.use("/api/auth", authRouter);
// app.use(notFound);
// app.use(errorHandler);

export default app;