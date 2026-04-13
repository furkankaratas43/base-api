import express from "express";
import mainRoutes from "@/modules/main/main.routes";
import authRoutes from "@/modules/auth/auth.routes";
import userRoutes from "@/modules/user/user.routes";
import {verifyToken} from "@/middlewares/auth.middleware";

const app = express();

app.use("/", mainRoutes);
app.use("/auth", authRoutes);
app.use("/users", verifyToken, userRoutes);

export default app;