import express from "express";
import {
    createUserController,
    getUsersController,
    getUserByIdController,
    updateUserController,
    deleteUserController,
    getEstudiantesDocenteController
    , getDocentesController
} from "../controllers/usuarioController.js";

import { verifyToken } from "../middlewares/authMiddleware.js"
import { roleMiddleware } from "../middlewares/roleMiddleware.js";

const router = express.Router();

router.post("/", verifyToken, roleMiddleware(["admin"]), createUserController);
router.get("/", verifyToken, roleMiddleware(["admin", "docente"]), getUsersController);
// Listar docentes (disponible para cualquier usuario autenticado)
router.get("/docentes", verifyToken, getDocentesController);
router.get("/:id", verifyToken, roleMiddleware(["admin", "docente"]), getUserByIdController);
router.put("/:id", verifyToken, roleMiddleware(["admin"]), updateUserController);
router.delete("/:id", verifyToken, roleMiddleware(["admin"]), deleteUserController);
router.get("/estudiantes-docente/:docenteId", verifyToken, roleMiddleware(["docente", "admin"]), getEstudiantesDocenteController);

export default router;
