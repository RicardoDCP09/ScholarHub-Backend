import { Router } from "express";
import { adminDashboard, teacherDashboard, studentDashboard } from "../controllers/dashboardController.js";
import { verifyToken } from "../middlewares/authMiddleware.js";
import { roleMiddleware } from "../middlewares/roleMiddleware.js";

const router = Router();

// Admin metrics
router.get('/admin', verifyToken, roleMiddleware(['admin']), adminDashboard);

// Teacher metrics (docente)
router.get('/teacher/:id', verifyToken, roleMiddleware(['docente','admin']), teacherDashboard);

// Student metrics
router.get('/student/:id', verifyToken, roleMiddleware(['estudiante','admin','docente']), studentDashboard);

export default router;
