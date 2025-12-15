import bcrypt from "bcrypt";
import pool from "../config/db.js"; // Asegúrate de que la ruta sea correcta

async function hashAllPasswords() {
    // Obtén todos los usuarios (ajustado a la BD actual)
    const { rows: users } = await pool.query('SELECT id_usuario, password FROM public."Usuario"');

    for (const user of users) {
        const pw = user.password ?? "";

        // Si la contraseña ya está hasheada, puedes saltarla (opcional)
        if (pw.startsWith("$2a$") || pw.startsWith("$2b$") || pw.startsWith("$2y$")) continue;

        const salt = await bcrypt.genSalt(10);
        const hashed = await bcrypt.hash(pw, salt);

        await pool.query(
            'UPDATE public."Usuario" SET password = $1 WHERE id_usuario = $2',
            [hashed, user.id_usuario]
        );
        console.log(`Contraseña actualizada para usuario ${user.id_usuario}`);
    }
    console.log("¡Todas las contraseñas han sido hasheadas!");
}

hashAllPasswords().then(() => process.exit());
