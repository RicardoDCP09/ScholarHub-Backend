import {
    createUser,
    getAllUsers,
    getUserById,
    updateUser,
    deleteUser,
    getEstudiantesByDocente,
    getDocentes
} from "../models/usuarioModels.js";

import { findUserByEmail } from "../models/authModels.js"
// Crear usuario
export const createUserController = async (req, res) => {
    try {
        const { nombre, apellido, correo, rol, password, telefono } = req.body;

        // Validar datos mínimos
        if (!nombre || !apellido || !correo || !rol || !password || !telefono) {
            return res.status(400).json({ error: "Todos los campos son obligatorios" });
        }

        // Verificar si ya existe usuario con ese correo
        const existingUser = await findUserByEmail(correo);
        if (existingUser) {
            return res.status(400).json({ error: "El correo ya está registrado" });
        }

        const newUser = await createUser({ nombre, apellido, correo, rol, password, telefono });
        res.status(201).json(newUser);
    } catch (error) {
        console.error("Error en createUserController:", error.message);
        res.status(500).json({ error: "Error al crear usuario" });
    }
};

// Obtener todos
export const getUsersController = async (req, res) => {
    try {
        const users = await getAllUsers();
        res.json(users);
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ error: "Error al obtener usuarios" });
    }
};

export const getDocentesController = async (req, res) => {
    try {
        const docentes = await getDocentes();
        res.json(docentes);
    } catch (error) {
        console.error('Error getDocentesController:', error.message);
        res.status(500).json({ error: 'Error al obtener docentes' });
    }
};

// Obtener por ID
export const getUserByIdController = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await getUserById(id);
        if (!user) return res.status(404).json({ error: "Usuario no encontrado" });
        res.json(user);
    } catch (error) {
        res.status(500).json({ error: "Error al obtener usuario" });
    }
};

// Actualizar
export const updateUserController = async (req, res) => {
    try {
        const { id } = req.params;
        const updatedUser = await updateUser(id, req.body);
        if (!updatedUser) return res.status(404).json({ error: "Usuario no encontrado" });
        res.json(updatedUser);
    } catch (error) {
        res.status(500).json({ error: "Error al actualizar usuario" });
    }
};

// Eliminar
export const deleteUserController = async (req, res) => {
    try {
        const { id } = req.params;
        const deletedUser = await deleteUser(id);
        if (!deletedUser) return res.status(404).json({ error: "Usuario no encontrado" });
        res.json({ message: "Usuario eliminado con éxito" });
    } catch (error) {
        res.status(500).json({ error: "Error al eliminar usuario" });
    }
};
//Estudiantes por profesor para la tesis
export const getEstudiantesDocenteController = async (req, res) => {
    try {
        const { docenteId } = req.params;
        const userIdFromToken = req.user?.id_usuario;
        const userRoleFromToken = req.user.rol;  // Rol del usuario logueado
        const parsedDocenteId = parseInt(docenteId, 10);
        if (isNaN(parsedDocenteId)) {
            return res.status(400).json({ error: "ID de docente inválido" });
        }
        if (userRoleFromToken !== 'admin' && userIdFromToken !== parsedDocenteId) {
            return res.status(403).json({ error: "No tienes permiso para ver los estudiantes de este docente" });
        }
        const estudiantes = await getEstudiantesByDocente(parsedDocenteId);
        res.status(200).json(estudiantes);
    } catch (error) {
        console.error("Error en getEstudiantesDocenteController:", error.message);
        res.status(500).json({ error: "Error al obtener estudiantes del docente" });
    }
};