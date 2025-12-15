
import { Router } from "express";
import {
    createResourceController,
    getResourcesController,
    getResourceByIdController,
    updateResourceController,
    deleteResourceController
    , toggleDisponibilidadController
} from "../controllers/recursoController.js";

import { verifyToken } from "../middlewares/authMiddleware.js";
import { roleMiddleware } from "../middlewares/roleMiddleware.js";

const router = Router();

router.get("/", getResourcesController);
router.get("/:id", verifyToken, getResourceByIdController);

router.post("/", verifyToken, roleMiddleware(["admin"]), createResourceController);
router.put("/:id", verifyToken, roleMiddleware(["admin"]), updateResourceController);
router.delete("/:id", verifyToken, roleMiddleware(["admin"]), deleteResourceController);
// Toggle disponibilidad (admin)
router.patch("/:id/toggle", verifyToken, roleMiddleware(["admin"]), toggleDisponibilidadController);

export default router;
