import {
    createResource,
    getResources,
    getResourceById,
    updateResource,
    deleteResource
    , toggleDisponibilidad, getPrestamosByRecurso
} from "../models/recursosModels.js";

export const createResourceController = async (req, res) => {
    try {
        const {
            nombre,
            tipo,
            disponibilidad,
            autor,
            area,
            anio,
            editorial,
            isbn,
            paginas,
            ubicacion_fisica,
            modelo,
            numero_serie,
            especificaciones,
            tutor,
            carrera,
            archivo_pdf,
            estado_investigacion
        } = req.body;

        // Validación: tipo es obligatorio y debe ser uno de los permitidos
        const tipoRaw = typeof tipo === 'string' ? tipo.trim().toLowerCase() : undefined;
        const allowed = ['libro', 'equipo', 'investigacion'];
        if (!tipoRaw) {
            return res.status(400).json({ error: 'El campo "tipo" es obligatorio' });
        }
        if (!allowed.includes(tipoRaw)) {
            return res.status(400).json({ error: `Tipo inválido. Valores permitidos: ${allowed.join(', ')}` });
        }

        const resource = await createResource({
            nombre,
            tipo: tipoRaw,
            disponibilidad: disponibilidad === undefined ? true : disponibilidad,
            autor,
            area,
            anio,
            editorial,
            isbn,
            paginas,
            ubicacion_fisica,
            modelo,
            numero_serie,
            especificaciones,
            tutor,
            carrera,
            archivo_pdf,
            estado_investigacion
        });

        res.status(201).json(resource);
    } catch (error) {
        console.error("Error al crear recurso:", error);
        res.status(500).json({ error: "Error al crear recurso" });
    }
};

export const getResourcesController = async (req, res) => {
    try {
        const resources = await getResources();
        res.json(resources);
    } catch (error) {
        console.error("Error al obtener recursos:", error);
        res.status(500).json({ error: "Error al obtener recursos" });
    }
};

export const getResourceByIdController = async (req, res) => {
    try {
        const resource = await getResourceById(req.params.id);
        if (!resource) return res.status(404).json({ error: "Recurso no encontrado" });
        res.json(resource);
    } catch (error) {
        console.error("Error al obtener recurso:", error);
        res.status(500).json({ error: "Error al obtener recurso" });
    }
};

export const updateResourceController = async (req, res) => {
    try {
        const {
            nombre,
            tipo,
            disponibilidad,
            autor,
            area,
            anio,
            editorial,
            isbn,
            paginas,
            ubicacion_fisica,
            modelo,
            numero_serie,
            especificaciones,
            tutor,
            carrera,
            archivo_pdf,
            estado_investigacion
        } = req.body;

        const updated = await updateResource(req.params.id, {
            nombre,
            tipo,
            disponibilidad,
            autor,
            area,
            anio,
            editorial,
            isbn,
            paginas,
            ubicacion_fisica,
            modelo,
            numero_serie,
            especificaciones,
            tutor,
            carrera,
            archivo_pdf,
            estado_investigacion
        });

        if (!updated) return res.status(404).json({ error: "Recurso no encontrado" });
        res.json(updated);
    } catch (error) {
        console.error("Error al actualizar recurso:", error);
        res.status(500).json({ error: "Error al actualizar recurso" });
    }
};

export const deleteResourceController = async (req, res) => {
    try {
        const { id } = req.params;
        const deleted = await deleteResource(Number(id));
        if (!deleted) return res.status(404).json({ error: 'Recurso no encontrado' });
        return res.json({ message: 'Recurso eliminado', deleted });
    } catch (err) {
        if (err && (err.code === 'HAS_PRESTAMOS' || err.code === '23503')) {
            return res.status(400).json({ error: 'No se puede eliminar el recurso: tiene préstamos asociados' });
        }
        console.error(err);
        return res.status(500).json({ error: 'Error interno del servidor' });
    }
};

export const toggleDisponibilidadController = async (req, res) => {
    try {
        const { id } = req.params;
        const updated = await toggleDisponibilidad(id);
        if (!updated) return res.status(404).json({ error: "Recurso no encontrado" });
        res.json(updated);
    } catch (error) {
        console.error("Error al cambiar la disponibilidad:", error);
        res.status(500).json({ error: "Error al actualizar disponibilidad" });
    }
};