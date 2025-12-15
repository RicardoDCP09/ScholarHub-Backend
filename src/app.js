import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import usuarioRoutes from "./routes/usuarioRoutes.js";
import recursoRoutes from "./routes/recursoRoutes.js";
import prestamoRoutes from "./routes/prestamoRoutes.js";
import investigacionRoutes from "./routes/investigacionRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
const app = express();

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.resolve("uploads")));

app.use("/api/usuarios", usuarioRoutes);
app.use("/api/recursos", recursoRoutes);
app.use("/api/prestamos", prestamoRoutes);
app.use("/api/investigaciones", investigacionRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/auth", authRoutes)
export default app;
