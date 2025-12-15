import { Router } from "express";
import {
    createLoanController,
    getLoansController,
    getLoanByIdController,
    getLoansByUserController,
    updateLoanController,
    deleteLoanController
} from "../controllers/prestamoController.js";

import { verifyToken } from "../middlewares/authMiddleware.js";
import { roleMiddleware } from "../middlewares/roleMiddleware.js";

const router = Router();

// Admin y Teacher pueden crear préstamos, Students solo GET
router.get("/", verifyToken, getLoansController);
router.get("/usuario/:id", verifyToken, getLoansByUserController);
router.get("/:id", verifyToken, getLoanByIdController);

router.post("/", verifyToken, roleMiddleware(["admin", "docente","estudiante"]), createLoanController);
router.put("/:id", verifyToken, roleMiddleware(["admin", "docente"]), updateLoanController);
router.delete("/:id", verifyToken, roleMiddleware(["admin"]), deleteLoanController);

export default router;
