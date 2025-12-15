
import {
    createLoan,
    getLoans,
    getLoansByUser,
    getLoanById,
    updateLoan,
    deleteLoan
} from "../models/prestamoModels.js";

export const createLoanController = async (req, res) => {
    try {
        const payload = {
            ...req.body,
            estado: req.body.estado ?? "pendiente",
        };

        if (payload.fecha_prestamo && !payload.fecha_inicio) {
            payload.fecha_inicio = payload.fecha_prestamo;
        }

        if (payload.fecha_devolucion && !payload.fecha_fin) {
            payload.fecha_fin = payload.fecha_devolucion;
        }

        const loan = await createLoan(payload);
        res.status(201).json(loan);
    } catch (error) {
        console.error(error);
        res.status(400).json({ error: error.message });
    }
};

export const getLoansController = async (req, res) => {
    try {
        const loans = await getLoans();
        res.json(loans);
    } catch (error) {
        res.status(500).json({ error: "Error al obtener préstamos" });
    }
};

export const getLoanByIdController = async (req, res) => {
    try {
        const loan = await getLoanById(req.params.id);
        if (!loan) return res.status(404).json({ error: "Préstamo no encontrado" });
        res.json(loan);
    } catch (error) {
        res.status(500).json({ error: "Error al obtener préstamo" });
    }
};

export const getLoansByUserController = async (req, res) => {
    try {
        const userId = req.params.id;
        const loans = await getLoansByUser(userId);
        res.json(loans);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al obtener préstamos del usuario" });
    }
};

export const updateLoanController = async (req, res) => {
    try {
        const payload = { ...req.body };

        if (payload.fecha_prestamo && !payload.fecha_inicio) {
            payload.fecha_inicio = payload.fecha_prestamo;
        }

        if (payload.fecha_devolucion && !payload.fecha_fin) {
            payload.fecha_fin = payload.fecha_devolucion;
        }

        if (payload.estado === "activo" && !payload.fecha_inicio) {
            payload.fecha_inicio = new Date();
        }

        if ((payload.estado === "completado" || payload.estado === "cancelado") && !payload.fecha_fin) {
            payload.fecha_fin = new Date();
        }

        const updated = await updateLoan(req.params.id, payload);
        if (!updated) return res.status(404).json({ error: "Préstamo no encontrado" });
        res.json(updated);
    } catch (error) {
        res.status(500).json({ error: "Error al actualizar préstamo" });
    }
};

export const deleteLoanController = async (req, res) => {
    try {
        const deleted = await deleteLoan(req.params.id);
        if (!deleted) return res.status(404).json({ error: "Préstamo no encontrado" });
        res.json({ message: "Préstamo eliminado y recurso liberado" });
    } catch (error) {
        res.status(500).json({ error: "Error al eliminar préstamo" });
    }
};
