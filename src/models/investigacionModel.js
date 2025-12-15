import pool from "../config/db.js";


export const createInvestigacion = async ({ titulo, resumen, anio, area, archivo, id_usuario }) => {
    const result = await pool.query(
        `INSERT INTO "Investigacion" (titulo, resumen, anio, area, archivo, estado, id_usuario)
     VALUES ($1, $2, $3, $4, $5, 'pendiente', $6) RETURNING *`,
        [titulo, resumen, anio, area, archivo, id_usuario]
    );
    return result.rows[0];
};

export const getInvestigaciones = async () => {
    const result = await pool.query(
        `SELECT i.*, u.nombre AS autor_nombre, u.apellido AS autor_apellido
     FROM "Investigacion" i
     LEFT JOIN "Usuario" u ON i.id_usuario = u.id_usuario
     ORDER BY i.id_investigacion DESC`
    );
    return result.rows;
};

export const getInvestigacionById = async (id_investigacion) => {
    const result = await pool.query(
        `SELECT i.*, u.nombre AS autor_nombre, u.apellido AS autor_apellido
     FROM "Investigacion" i
     LEFT JOIN "Usuario" u ON i.id_usuario = u.id_usuario
     WHERE i.id_investigacion = $1`,
        [id_investigacion]
    );
    return result.rows[0];
};

export const getInvestigacionesByUsuario = async (id_usuario) => {
    const result = await pool.query(
        `SELECT * FROM "Investigacion" WHERE id_usuario = $1 ORDER BY id_investigacion DESC`,
        [id_usuario]
    );
    return result.rows;
};

export const getInvestigacionesByTutor = async (tutor_id) => {
    const result = await pool.query(
        `SELECT i.*, u.nombre AS autor_nombre, u.apellido AS autor_apellido
     FROM "Investigacion" i
     LEFT JOIN "Usuario" u ON i.id_usuario = u.id_usuario
     WHERE i.tutor_id = $1
     ORDER BY i.id_investigacion DESC`,
        [tutor_id]
    );
    return result.rows;
};

export const requestTutorForInvestigacion = async (id_investigacion, requested_tutor_id) => {
    // Sólo establecer requested_tutor_id, no tocar el campo estado (flujo de aprobación separado)
    const result = await pool.query(
        `UPDATE "Investigacion" SET requested_tutor_id = $1 WHERE id_investigacion = $2 RETURNING *`,
        [requested_tutor_id, id_investigacion]
    );
    return result.rows[0];
};

export const assignTutorToInvestigacion = async (id_investigacion, tutor_id) => {
    // Asignar tutor y limpiar requested_tutor_id. No modificar estado (aprobaciones son independientes)
    const result = await pool.query(
        `UPDATE "Investigacion" SET tutor_id = $1, requested_tutor_id = NULL WHERE id_investigacion = $2 RETURNING *`,
        [tutor_id, id_investigacion]
    );
    return result.rows[0];
};

export const updateInvestigacion = async (id_investigacion, { titulo, resumen, anio, area, archivo, estado }) => {
    const result = await pool.query(
        `UPDATE "Investigacion"
     SET titulo = COALESCE($1, titulo),
         resumen = COALESCE($2, resumen),
         anio = COALESCE($3, anio),
         area = COALESCE($4, area),
         archivo = COALESCE($5, archivo),
         estado = COALESCE($6, estado)
     WHERE id_investigacion = $7
     RETURNING *`,
        [titulo, resumen, anio, area, archivo, estado, id_investigacion]
    );
    return result.rows[0];
};

export const setEstadoInvestigacion = async (id_investigacion, estado) => {
    const result = await pool.query(
        `UPDATE "Investigacion" SET estado = $1 WHERE id_investigacion = $2 RETURNING *`,
        [estado, id_investigacion]
    );
    return result.rows[0];
};

export const linkInvestigacionToRecurso = async (id_investigacion, id_recurso) => {
    const result = await pool.query(
        `UPDATE "Investigacion" SET id_recurso = $1 WHERE id_investigacion = $2 RETURNING *`,
        [id_recurso, id_investigacion]
    );
    return result.rows[0];
};

export const deleteUsuarioInvestigacionByInvestigacion = async (id_investigacion) => {
    const result = await pool.query(
        `DELETE FROM "Usuario_Investigacion" WHERE id_investigacion = $1 RETURNING *`,
        [id_investigacion]
    );
    return result.rows;
};

export const deleteDocumentoInvestigacionByInvestigacion = async (id_investigacion) => {
    const result = await pool.query(
        `DELETE FROM "Documento_Investigacion" WHERE id_investigacion = $1 RETURNING *`,
        [id_investigacion]
    );
    return result.rows;
};

export const deleteInvestigacionCascade = async (id_investigacion) => {
    await deleteDocumentoInvestigacionByInvestigacion(id_investigacion);
    await deleteUsuarioInvestigacionByInvestigacion(id_investigacion);
    const result = await pool.query(
        `DELETE FROM "Investigacion" WHERE id_investigacion = $1 RETURNING *`,
        [id_investigacion]
    );
    return result.rows[0];
};
