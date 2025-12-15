
import pool from "../config/db.js";

const buildLoanQuery = (extraWhere = "", params = []) => {
    const base = `SELECT 
            p.*, 
            json_build_object(
                'id_usuario', u.id_usuario,
                'nombre', u.nombre,
                'apellido', u.apellido,
                'correo', u.correo,
                'rol', u.rol,
                'telefono', u.telefono
            ) AS usuario,
            json_build_object(
                'id_recurso', r.id_recurso,
                'nombre', r.nombre,
                'tipo', r.tipo,
                'autor', r.autor,
                'disponibilidad', r.disponibilidad
            ) AS recurso
        FROM "Prestamo" p
        JOIN "Usuario" u ON p.id_usuario = u.id_usuario
        JOIN "Recurso" r ON p.id_recurso = r.id_recurso`;
    return {
        text: `${base} ${extraWhere}`,
        values: params
    };
};

const fetchLoanWithRelations = async (id_prestamo) => {
    const query = buildLoanQuery("WHERE p.id_prestamo = $1", [id_prestamo]);
    const result = await pool.query(query);
    return result.rows[0] ?? null;
};

export const createLoan = async ({
    id_usuario,
    id_recurso,
    fecha_inicio,
    fecha_fin,
    fecha_prestamo,
    fecha_devolucion,
    estado,
}) => {
    const desiredEstado = estado ?? "pendiente";

    // Validar recurso existente
    const recurso = await pool.query(
        `SELECT disponibilidad FROM "Recurso" WHERE id_recurso = $1`,
        [id_recurso]
    );

    if (!recurso.rows.length) {
        throw new Error("Recurso no encontrado");
    }

    if (desiredEstado === "activo" && !recurso.rows[0].disponibilidad) {
        throw new Error("Recurso no disponible");
    }

    const now = new Date();
    const fechaInicioBase = fecha_inicio ?? fecha_prestamo ?? now;
    let fechaFinBase = fecha_fin ?? fecha_devolucion ?? null;

    if (!fechaFinBase) {
        const tentative = new Date(fechaInicioBase);
        tentative.setDate(tentative.getDate() + 7);
        fechaFinBase = tentative;
    }

    const fechaInicioFinal = new Date(fechaInicioBase);
    const fechaFinFinal = new Date(fechaFinBase);

    const result = await pool.query(
        `INSERT INTO "Prestamo" (id_usuario, id_recurso, fecha_inicio, fecha_fin, estado)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id_prestamo`,
        [
            id_usuario,
            id_recurso,
            fechaInicioFinal,
            fechaFinFinal,
            desiredEstado
        ]
    );

    const created = result.rows[0];

    if (desiredEstado === "activo") {
        await pool.query(
            `UPDATE "Recurso" SET disponibilidad = false WHERE id_recurso = $1`,
            [id_recurso]
        );
    }

    return await fetchLoanWithRelations(created.id_prestamo);
};

export const getLoans = async () => {
    const query = buildLoanQuery("ORDER BY p.id_prestamo DESC");
    const result = await pool.query(query);
    return result.rows;
};

export const getLoansByUser = async (id_usuario) => {
    const query = buildLoanQuery("WHERE p.id_usuario = $1 ORDER BY p.id_prestamo DESC", [id_usuario]);
    const result = await pool.query(query);
    return result.rows;
};

export const getLoanById = async (id_prestamo) => {
    return await fetchLoanWithRelations(id_prestamo);
};

export const updateLoan = async (id_prestamo, payload = {}) => {
    const normalized = { ...payload };

    if (Object.prototype.hasOwnProperty.call(normalized, "fecha_prestamo") && !Object.prototype.hasOwnProperty.call(normalized, "fecha_inicio")) {
        normalized.fecha_inicio = normalized.fecha_prestamo;
    }

    if (Object.prototype.hasOwnProperty.call(normalized, "fecha_devolucion") && !Object.prototype.hasOwnProperty.call(normalized, "fecha_fin")) {
        normalized.fecha_fin = normalized.fecha_devolucion;
    }

    const fields = [];
    const values = [];
    let index = 1;

    if (Object.prototype.hasOwnProperty.call(normalized, "fecha_inicio")) {
        fields.push(`fecha_inicio = $${index++}`);
        values.push(normalized.fecha_inicio);
    }

    if (Object.prototype.hasOwnProperty.call(normalized, "fecha_fin")) {
        fields.push(`fecha_fin = $${index++}`);
        values.push(normalized.fecha_fin);
    }

    if (Object.prototype.hasOwnProperty.call(normalized, "estado")) {
        fields.push(`estado = $${index++}`);
        values.push(normalized.estado);
    }

    if (!fields.length) {
        return await fetchLoanWithRelations(id_prestamo);
    }

    values.push(id_prestamo);

    const result = await pool.query(
        `UPDATE "Prestamo"
         SET ${fields.join(", ")}
         WHERE id_prestamo = $${index}
         RETURNING *`,
        values
    );

    const updated = result.rows[0];
    if (!updated) return null;

    // Ajustar disponibilidad según estado
    if (Object.prototype.hasOwnProperty.call(normalized, "estado")) {
        if (normalized.estado === "activo") {
            await pool.query(
                `UPDATE "Recurso" SET disponibilidad = false WHERE id_recurso = $1`,
                [updated.id_recurso]
            );
        } else if (normalized.estado === "completado" || normalized.estado === "cancelado") {
            await pool.query(
                `UPDATE "Recurso" SET disponibilidad = true WHERE id_recurso = $1`,
                [updated.id_recurso]
            );
        }
    }

    return await fetchLoanWithRelations(id_prestamo);
};

export const deleteLoan = async (id_prestamo) => {
    const prestamo = await pool.query(
        `DELETE FROM "Prestamo" WHERE id_prestamo = $1 RETURNING *`,
        [id_prestamo]
    );

    const deleted = prestamo.rows[0];
    if (!deleted) return null;

    await pool.query(
        `UPDATE "Recurso" SET disponibilidad = true WHERE id_recurso = $1`,
        [deleted.id_recurso]
    );

    return deleted;
};
