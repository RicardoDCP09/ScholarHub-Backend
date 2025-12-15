import pool from "../config/db.js";

export const createUser = async ({ nombre, apellido, correo, rol, password }) => {
    const result = await pool.query(
        `INSERT INTO "Usuario" (nombre, apellido, correo, rol, password)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [nombre, apellido, correo, rol, password]
    );
    return result.rows[0];
};

export const findUserByEmail = async (correo) => {
    const result = await pool.query(
        `SELECT * FROM "Usuario" WHERE correo = $1`,
        [correo]
    );
    return result.rows[0];
};
