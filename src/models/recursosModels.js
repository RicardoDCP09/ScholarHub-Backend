import pool from "../config/db.js";

export const createResource = async ({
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
}) => {
    const tipoNormalized = typeof tipo === 'string' ? tipo.trim().toLowerCase() : null;
    const disponibilidadVal = disponibilidad === undefined ? true : disponibilidad;
    const result = await pool.query(
        `INSERT INTO "Recurso" (
            nombre, tipo, disponibilidad, autor, area, anio,
            editorial, isbn, paginas, ubicacion_fisica,
            modelo, numero_serie, especificaciones,
            tutor, carrera, archivo_pdf, estado_investigacion
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17) 
        RETURNING *`,
        [
            nombre, tipoNormalized, disponibilidadVal, autor, area, anio,
            editorial, isbn, paginas, ubicacion_fisica,
            modelo, numero_serie, especificaciones,
            tutor, carrera, archivo_pdf, estado_investigacion
        ]
    );
    return result.rows[0];
};

export const getResources = async () => {
    const result = await pool.query(`SELECT * FROM "Recurso"`);
    return result.rows;
};

export const getResourceById = async (id_recurso) => {
    const result = await pool.query(
        `SELECT * FROM "Recurso" WHERE id_recurso = $1`,
        [id_recurso]
    );
    return result.rows[0];
};

export const updateResource = async (id_recurso, {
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
}) => {
    const result = await pool.query(
        `UPDATE "Recurso" SET 
            nombre = $1, tipo = $2, disponibilidad = $3,
            autor = $4, area = $5, anio = $6,
            editorial = $7, isbn = $8, paginas = $9, ubicacion_fisica = $10,
            modelo = $11, numero_serie = $12, especificaciones = $13,
            tutor = $14, carrera = $15, archivo_pdf = $16, estado_investigacion = $17
        WHERE id_recurso = $18 RETURNING *`,
        [
            nombre, tipo, disponibilidad, autor, area, anio,
            editorial, isbn, paginas, ubicacion_fisica,
            modelo, numero_serie, especificaciones,
            tutor, carrera, archivo_pdf, estado_investigacion,
            id_recurso
        ]
    );
    return result.rows[0];
};

export const getPrestamosByRecurso = async (id_recurso) => {
    const res = await pool.query('SELECT * FROM "Prestamo" WHERE id_recurso = $1', [id_recurso]);
    return res.rows;
};

export const deleteResource = async (id_recurso) => {
    const prestamosRes = await pool.query(
        'SELECT COUNT(*) AS cnt FROM "Prestamo" WHERE id_recurso = $1',
        [id_recurso]
    );
    const cnt = Number(prestamosRes.rows[0]?.cnt ?? 0);
    if (cnt > 0) {
        const err = new Error('El recurso tiene préstamos asociados y no puede eliminarse');
        err.code = 'HAS_PRESTAMOS';
        throw err;
    }

    const res = await pool.query(
        'DELETE FROM "Recurso" WHERE id_recurso = $1 RETURNING *',
        [id_recurso]
    );
    return res.rows[0];
};

export const toggleDisponibilidad = async (id_recurso) => {
    const current = await pool.query(`SELECT disponibilidad FROM "Recurso" WHERE id_recurso = $1`, [id_recurso]);
    if (!current.rows.length) return null;
    const disponibilidadActual = current.rows[0].disponibilidad;
    const nueva = !disponibilidadActual;
    const result = await pool.query(
        `UPDATE "Recurso" SET disponibilidad = $1 WHERE id_recurso = $2 RETURNING *`,
        [nueva, id_recurso]
    );
    return result.rows[0];
};