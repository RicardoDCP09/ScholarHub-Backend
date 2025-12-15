import path from 'path';
import fs from 'fs';
import slugify from 'slugify';
import {
    createInvestigacion,
    getInvestigaciones,
    getInvestigacionById,
    getInvestigacionesByUsuario,
    updateInvestigacion,
    setEstadoInvestigacion,
    linkInvestigacionToRecurso,
    deleteInvestigacionCascade,
    getInvestigacionesByTutor,
    requestTutorForInvestigacion,
    assignTutorToInvestigacion,
} from "../models/investigacionModel.js";

import { createResource, getPrestamosByRecurso, getResourceById, deleteResource } from "../models/recursosModels.js";
import pool from "../config/db.js";

export const createInvestigacionController = async (req, res) => {
    try {
        const { titulo, resumen, anio:anioRaw , area } = req.body;
        const anio = parseInt(anioRaw, 10) || null;

        const id_usuario = req.user?.id_usuario || req.body.id_usuario;

        if (!id_usuario) return res.status(400).json({ error: "id_usuario requerido" });
        if (!titulo) return res.status(400).json({ error: "titulo requerido" });
        if (!req.file) return res.status(400).json({ error: "archivo (PDF) requerido" });

        // 1. Insertamos con archivo temporal (ruta que multer creó)
        const tempPath = `/uploads/tesis/${req.file.filename}`;
        let investigacion = await createInvestigacion({
            titulo,
            resumen,
            anio,
            area,
            archivo: tempPath,
            id_usuario
        });

        // Renombrar el archivo con un nombre seguro
        const ext = path.extname(req.file.originalname) || ".pdf";
        const safeTitle = slugify(titulo, { lower: true, strict: true }).substring(0, 150) || `invest-${investigacion.id_investigacion}`;
        const newFileName = `${safeTitle}-id${investigacion.id_investigacion}${ext}`;
        const uploadsDir = path.join(process.cwd(), "uploads", "tesis");
        const oldPath = path.join(uploadsDir, req.file.filename);
        const newPath = path.join(uploadsDir, newFileName);

        // Asegurar que exista la carpeta uploads/tesis
        if (!fs.existsSync(uploadsDir)) {
            fs.mkdirSync(uploadsDir, { recursive: true });
            console.log("Creada carpeta:", uploadsDir);
        }

        try {
            fs.renameSync(oldPath, newPath);
        } catch (fsErr) {
            console.error("Error renombrando archivo:", fsErr);
        }

        investigacion = await updateInvestigacion(investigacion.id_investigacion, {
            archivo: `/uploads/tesis/${newFileName}`
        });

        return res.status(201).json(investigacion);
    } catch (error) {
        console.error("createInvestigacionController error:", error);
        return res.status(500).json({ error: error.message || "Error interno" });
    }
};
export const listInvestigacionesController = async (req, res) => {
    try {
        const rows = await getInvestigaciones();
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al obtener investigaciones" });
    }
};

export const getInvestigacionController = async (req, res) => {
    try {
        const inv = await getInvestigacionById(req.params.id);
        if (!inv) return res.status(404).json({ error: "Investigación no encontrada" });
        res.json(inv);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al obtener investigación" });
    }
};

export const listMisInvestigacionesController = async (req, res) => {
    try {
        const id_usuario = req.user?.id_usuario;
        if (!id_usuario) return res.status(401).json({ error: "Usuario no identificado" });
        const role = req.user?.rol;
        let rows;
        if (role === 'docente') {
            // Para docentes, devolver las investigaciones donde son tutor
            rows = await getInvestigacionesByTutor(id_usuario);
        } else {
            rows = await getInvestigacionesByUsuario(id_usuario);
        }
        return res.json(rows);
    } catch (error) {
        console.error("listMisInvestigacionesController error:", error);
        return res.status(500).json({ error: error.message || "Error interno" });
    }
};

export const updateInvestigacionController = async (req, res) => {
    try {
        const id = req.params.id;
        const { titulo, resumen, anio: anioRaw, area, estado } = req.body;
        const anio = anioRaw ? parseInt(anioRaw, 10) : undefined;

        // Si multer agregó req.file, actualizar la ruta
        const archivo = req.file ? `/uploads/tesis/${req.file.filename}` : req.body.archivo;

        const updated = await updateInvestigacion(id, {
            titulo,
            resumen,
            anio,
            area,
            archivo,
            estado
        });

        return res.json(updated);
    } catch (error) {
        console.error("updateInvestigacionController error:", error);
        return res.status(500).json({ error: error.message || "Error interno" });
    }
};

export const approveByTeacherController = async (req, res) => {
    try {
        const { id } = req.params;
        // solo un docente revisa: cambiar estado a 'aprobado_docente'
        const updated = await setEstadoInvestigacion(id, "aprobado_docente");
        if (!updated) return res.status(404).json({ error: "Investigación no encontrada" });
        res.json({ message: "Investigación aprobada por docente", investigacion: updated });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al aprobar investigación" });
    }
};

export const rejectByTeacherController = async (req, res) => {
    try {
        const { id } = req.params;
        const { motivo } = req.body; // opcional
        const updated = await setEstadoInvestigacion(id, "rechazada");
        if (!updated) return res.status(404).json({ error: "Investigación no encontrada" });
        res.json({ message: "Investigación rechazada", investigacion: updated, motivo: motivo || null });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al rechazar investigación" });
    }
};

export const approveByAdminController = async (req, res) => {
    try {
        const { id } = req.params;

        // obtener investigacion
        const inv = await getInvestigacionById(id);
        if (!inv) return res.status(404).json({ error: "Investigación no encontrada" });

        // Solo se permite aprobar admin si estado = aprobado_docente (opcional)
        if (inv.estado !== 'aprobado_docente') {
            return res.status(400).json({ error: "La investigación no ha sido aprobada por el docente" });
        }

        // Crear Recurso en tabla "Recurso"
        const nombre = inv.titulo;
        const tipo = "investigacion";
        const disponibilidad = true;

        const recurso = await createResource({ nombre, tipo, disponibilidad });

        // Vincular investigación con el recurso insertado
        await linkInvestigacionToRecurso(id, recurso.id_recurso);

        // Marcar investigacion como aprobada por admin
        const updated = await setEstadoInvestigacion(id, "aprobado_admin");

        res.json({ message: "Investigación aprobada y convertida en recurso", investigacion: updated, recurso });
    } catch (error) {
        console.error("approveByAdminController:", error);
        res.status(500).json({ error: error.message });
    }
};

export const deleteInvestigacionController = async (req, res) => {
    try {
        const id = req.params.id;
        const inv = await getInvestigacionById(id);
        if (!inv) return res.status(404).json({ error: "Investigación no encontrada" });

        if (!inv.id_recurso) {
            const deleted = await deleteInvestigacionCascade(id);
            if (!deleted) return res.status(404).json({ error: "No eliminada" });
            try {
                if (inv.archivo && inv.archivo.startsWith('/uploads')) {
                    const filePath = path.join(process.cwd(), inv.archivo);
                    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
                }
            } catch (fsErr) { console.warn("No eliminó archivo:", fsErr); }
            return res.json({ message: "Investigación eliminada" });
        }

        const recursoId = inv.id_recurso;
    const prestamos = await getPrestamosByRecurso(recursoId);
        if (Array.isArray(prestamos) && prestamos.length > 0) {
            return res.status(400).json({
                error: "No se puede eliminar la investigación: existen préstamos vinculados al recurso",
                prestamos_blocking: prestamos.map(p => ({ id_prestamo: p.id_prestamo ?? p.id, id_usuario: p.id_usuario ?? p.usuario_id }))
            });
        }

        const recurso = await getResourceById(recursoId);
        if (recurso) {
            await deleteResource(recursoId);
            try {
                const archivoRecurso = recurso.archivo_pdf || recurso.archivo;
                if (archivoRecurso && archivoRecurso.startsWith('/uploads')) {
                    const filePathRec = path.join(process.cwd(), archivoRecurso);
                    if (fs.existsSync(filePathRec)) fs.unlinkSync(filePathRec);
                }
            } catch (fsErr) { console.warn("No eliminó archivo recurso:", fsErr); }
        }

        const deletedInv = await deleteInvestigacionCascade(id);
        if (!deletedInv) return res.status(500).json({ error: "No pudo eliminar investigación" });

        try {
            if (inv.archivo && inv.archivo.startsWith('/uploads')) {
                const filePath = path.join(process.cwd(), inv.archivo);
                if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
            }
        } catch (fsErr) { console.warn("No eliminó archivo investigacion:", fsErr); }

        return res.json({ message: "Investigación y recurso asociados eliminados" });
    } catch (error) {
        console.error("deleteInvestigacionController error:", error);
        return res.status(500).json({ error: error.message || "Error al eliminar investigación" });
    }
};

export const requestTutorController = async (req, res) => {
    try {
        const id = req.params.id;
        const requesterId = req.user?.id_usuario;
        const { requested_tutor_id } = req.body;

        if (!requesterId) return res.status(401).json({ error: "Usuario no identificado" });
        if (!requested_tutor_id) return res.status(400).json({ error: "requested_tutor_id requerido" });

        // Opcional: comprobar que la investigación pertenece al usuario
        const inv = await getInvestigacionById(id);
        if (!inv) return res.status(404).json({ error: "Investigación no encontrada" });
        if (inv.id_usuario !== requesterId) return res.status(403).json({ error: "No tienes permiso sobre esta investigación" });

        // Si ya existe un tutor asignado, no permitir solicitar otro
        if (inv.tutor_id) {
            return res.status(400).json({ error: 'Esta investigación ya tiene un tutor asignado' });
        }

        const updated = await requestTutorForInvestigacion(id, requested_tutor_id);
        res.json({ message: 'Solicitud de tutor registrada', investigacion: updated });
    } catch (error) {
        console.error('requestTutorController error:', error);
        res.status(500).json({ error: error.message || 'Error interno' });
    }
};

export const assignTutorController = async (req, res) => {
    try {
        const id = req.params.id;
        const userId = req.user?.id_usuario;
        const { tutor_id } = req.body;

        // Solo admin o el propio tutor pueden asignar/aceptar
        const inv = await getInvestigacionById(id);
        if (!inv) return res.status(404).json({ error: "Investigación no encontrada" });

        // Si ya hay un tutor asignado, no permitir reasignar
        if (inv.tutor_id) {
            return res.status(400).json({ error: 'Esta investigación ya tiene un tutor asignado' });
        }

        // If tutor is assigning himself, ensure the user is that tutor
        if (req.user?.rol === 'docente' && tutor_id && Number(tutor_id) !== userId) {
            return res.status(403).json({ error: 'Un docente solo puede aceptarse a sí mismo como tutor' });
        }

        const assigned = await assignTutorToInvestigacion(id, tutor_id || userId);
        res.json({ message: 'Tutor asignado', investigacion: assigned });
    } catch (error) {
        console.error('assignTutorController error:', error);
        res.status(500).json({ error: error.message || 'Error interno' });
    }
};

export const listSolicitudesParaTutorController = async (req, res) => {
    try {
        const tutorId = req.user?.id_usuario;
        if (!tutorId) return res.status(401).json({ error: 'Usuario no identificado' });

        // Buscar investigaciones donde requested_tutor_id = tutorId
        const result = await pool.query(
            `SELECT i.*, u.nombre AS autor_nombre, u.apellido AS autor_apellido
             FROM "Investigacion" i
             LEFT JOIN "Usuario" u ON i.id_usuario = u.id_usuario
             WHERE i.requested_tutor_id = $1 ORDER BY i.id_investigacion DESC`,
            [tutorId]
        );
        return res.json(result.rows);
    } catch (error) {
        console.error('listSolicitudesParaTutorController error:', error);
        res.status(500).json({ error: error.message || 'Error interno' });
    }
};