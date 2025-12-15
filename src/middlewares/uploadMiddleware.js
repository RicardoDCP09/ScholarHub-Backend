import multer from "multer";
import fs from "fs";
import path from "path";

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = "./uploads/tesis";
        fs.mkdirSync(uploadDir, { recursive: true });
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        // Guardamos primero con nombre aleatorio
        const ext = path.extname(file.originalname);
        const tempName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
        cb(null, tempName);
    }
});

const fileFilter = (req, file, cb) => {
    if (file.mimetype === "application/pdf") {
        cb(null, true);
    } else {
        cb(new Error("Solo se permiten archivos PDF"));
    }
};

export const upload = multer({ storage, fileFilter });
