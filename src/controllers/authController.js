import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { createUser, findUserByEmail } from "../models/authModels.js";

dotenv.config();

export const register = async (req, res) => {
    const { nombre, apellido, correo, password, rol } = req.body;

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await createUser({
            nombre,
            apellido,
            correo,
            rol,
            password: hashedPassword,
        });

        res.json({ message: "Usuario registrado", user });
    } catch (error) {
        res.status(500).json({ message: "Error en registro", error: error.message });
    }
};

export const login = async (req, res) => {
    const { correo, password } = req.body;

    try {
        const user = await findUserByEmail(correo);
        if (!user) return res.status(404).json({ message: "Usuario no encontrado" });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(401).json({ message: "Credenciales inválidas" });

        const token = jwt.sign(
            { id_usuario: user.id_usuario, rol: user.rol },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES }
        );

        res.json({ token, user });
    } catch (error) {
        res.status(500).json({ message: "Error en login", error: error.message });
    }
};

export const logout = async (req, res) => {
    res.cookie('token', "", {
        expires: new Date(0)
    })
    return res.json({ message: "Logged out successfully" })
}