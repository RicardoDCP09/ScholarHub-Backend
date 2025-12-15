import { Router } from "express";
import {
    createInvestigacionController,
    listInvestigacionesController,
    getInvestigacionController,
    listMisInvestigacionesController,
    updateInvestigacionController,
    approveByTeacherController,
    rejectByTeacherController,
    approveByAdminController,
    deleteInvestigacionController
    , requestTutorController, assignTutorController, listSolicitudesParaTutorController
} from "../controllers/investigacionController.js";

import { verifyToken } from "../middlewares/authMiddleware.js";
import { roleMiddleware } from "../middlewares/roleMiddleware.js";
import { upload } from "../middlewares/uploadMiddleware.js";
const router = Router();

router.get("/", verifyToken, listInvestigacionesController);
// Mis investigaciones (estudiante)
router.get("/misinvestigaciones", verifyToken, listMisInvestigacionesController); // /api/investigaciones/mias/usuario

router.get("/:id", verifyToken, getInvestigacionController);


// Crear (estudiante)
router.post(
    "/",
    verifyToken,
    roleMiddleware(["estudiante"]),
    upload.single("archivo"),
    (req, res, next) => {
        if (req.file) {
            req.body.archivo = `/uploads/tesis/${req.file.filename}`;
        }
        next();
    },
    createInvestigacionController
);

// Actualizar (autor o admin/docente) 
router.put( "/:id",
    verifyToken,
    roleMiddleware(["admin", "docente", "estudiante"]),
    upload.single("archivo"),
    (req, res, next) => {
        if (req.file) {
            req.body.archivo = `/uploads/tesis/${req.file.filename}`;
        }
        next();
    },
    updateInvestigacionController);

// Revisión docente (aprobar / rechazar)
router.put("/:id/aprobar-docente", verifyToken, roleMiddleware(["docente","admin"]), approveByTeacherController);
router.put("/:id/rechazar", verifyToken, roleMiddleware(["docente","admin"]), rejectByTeacherController);
router.put("/:id/aprobar-admin", verifyToken, roleMiddleware(["admin"]), approveByAdminController);

// Solicitar tutor (estudiante solicita un tutor para su investigacion)
router.post("/:id/request-tutor", verifyToken, roleMiddleware(["estudiante"]), requestTutorController);

// El tutor puede asignarse/aceptar la solicitud o admin puede asignar
router.patch("/:id/assign-tutor", verifyToken, roleMiddleware(["docente","admin"]), assignTutorController);

// Listar solicitudes pendientes para el docente
router.get("/solicitudes/tutor", verifyToken, roleMiddleware(["docente"]), listSolicitudesParaTutorController);

// Eliminar (solo admin)
router.delete("/:id", verifyToken, roleMiddleware(["admin", "docente","estudiante"]), deleteInvestigacionController);

export default router;
