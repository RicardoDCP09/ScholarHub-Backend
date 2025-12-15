import pool from "../config/db.js";

// Crear usuario
export const createUser = async ({ nombre, apellido, correo, rol, password, telefono }) => {
    const result = await pool.query(
        `INSERT INTO "Usuario" (nombre, apellido, correo, rol, password,telefono)
     VALUES ($1, $2, $3, $4, $5,$6) RETURNING *`,
        [nombre, apellido, correo, rol, password, telefono]
    );
    return result.rows[0];
};

// Obtener todos los usuarios
export const getAllUsers = async () => {
    const result = await pool.query(`SELECT * FROM "Usuario" ORDER BY id_usuario ASC`);
    return result.rows;
};

// Buscar usuario por ID
export const getUserById = async (id_usuario) => {
    const result = await pool.query(
        `SELECT * FROM "Usuario" WHERE id_usuario = $1`,
        [id_usuario]
    );
    return result.rows[0];
};

// Actualizar usuario
export const updateUser = async (id_usuario, payload = {}) => {
    const fields = [];
    const values = [];
    let index = 1;

    if (Object.prototype.hasOwnProperty.call(payload, "nombre")) {
        fields.push(`nombre = $${index++}`);
        values.push(payload.nombre);
    }

    if (Object.prototype.hasOwnProperty.call(payload, "apellido")) {
        fields.push(`apellido = $${index++}`);
        values.push(payload.apellido);
    }

    if (Object.prototype.hasOwnProperty.call(payload, "correo")) {
        fields.push(`correo = $${index++}`);
        values.push(payload.correo);
    }

    if (Object.prototype.hasOwnProperty.call(payload, "rol")) {
        fields.push(`rol = $${index++}`);
        values.push(payload.rol);
    }

    if (Object.prototype.hasOwnProperty.call(payload, "telefono")) {
        fields.push(`telefono = $${index++}`);
        values.push(payload.telefono);
    }

    if (Object.prototype.hasOwnProperty.call(payload, "password") && payload.password !== undefined && payload.password !== "") {
        fields.push(`password = $${index++}`);
        values.push(payload.password);
    }

    if (!fields.length) {
        return await getUserById(id_usuario);
    }

    values.push(id_usuario);

    const result = await pool.query(
        `UPDATE "Usuario"
     SET ${fields.join(", ")}
     WHERE id_usuario = $${index} RETURNING *`,
        values
    );

    return result.rows[0];
};

// Eliminar usuario
export const deleteUser = async (id_usuario) => {
    const result = await pool.query(
        `DELETE FROM "Usuario" WHERE id_usuario = $1 RETURNING *`,
        [id_usuario]
    );
    return result.rows[0];
};

export const getEstudiantesByDocente = async (docenteId) => {
    try {
        const result = await pool.query(
            `WITH tutorias AS (
                SELECT DISTINCT i.id_investigacion
                FROM "Investigacion" i
                WHERE i.tutor_id = $1

                UNION

                SELECT DISTINCT ui.id_investigacion
                FROM "Usuario_Investigacion" ui
                WHERE ui.id_usuario = $1
                    AND lower(coalesce(ui.rol, '')) = 'tutor'
            ), estudiantes AS (
                SELECT DISTINCT inv.id_investigacion, inv.id_usuario AS estudiante_id
                FROM tutorias t
                JOIN "Investigacion" inv ON inv.id_investigacion = t.id_investigacion
                WHERE inv.id_usuario IS NOT NULL

                UNION

                SELECT DISTINCT ui.id_investigacion, ui.id_usuario AS estudiante_id
                FROM tutorias t
                JOIN "Usuario_Investigacion" ui ON ui.id_investigacion = t.id_investigacion
                WHERE lower(coalesce(ui.rol, '')) = 'estudiante'
            )
            SELECT DISTINCT
                u.id_usuario,
                u.nombre,
                u.apellido,
                u.correo,
                u.telefono,
                u.rol,
                NULL::date AS fecha_registro,
                inv.id_investigacion,
                inv.titulo AS titulo_investigacion,
                inv.anio,
                inv.area,
                inv.estado
            FROM estudiantes e
            JOIN "Usuario" u ON u.id_usuario = e.estudiante_id
            JOIN "Investigacion" inv ON inv.id_investigacion = e.id_investigacion
            WHERE lower(u.rol) = 'estudiante'
            ORDER BY u.nombre ASC, u.apellido ASC`,
            [docenteId]
        );

        return result.rows;
    } catch (error) {
        console.error('Error en getEstudiantesByDocente:', error);
        throw error;
    }
};

// Obtener solo docentes
export const getDocentes = async () => {
    const result = await pool.query(`SELECT id_usuario, nombre, apellido, correo, rol, telefono FROM "Usuario" WHERE rol = 'docente' ORDER BY nombre ASC`);
    return result.rows;
};
