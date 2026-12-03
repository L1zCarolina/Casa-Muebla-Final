// Middleware de subida de imágenes: usa Cloudinary en la nube (permanente) o /tmp en local
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");
require("dotenv").config();

// Filtrar archivos permitidos (solo imágenes)
const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Formato de archivo no permitido. Solo se aceptan imágenes."), false);
  }
};

let storage;

// Si están configuradas las credenciales de Cloudinary, guarda las imágenes de forma permanente en la nube
if (
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });

  storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
      folder: "casa-muebla-carpinteria", // Carpeta dentro de tu cuenta de Cloudinary
      allowed_formats: ["jpg", "jpeg", "png", "gif", "webp"],
    },
  });
  console.log("☁️ Almacenamiento de imágenes configurado en Cloudinary");
} else {
  // Respaldo seguro para desarrollo local o entorno de solo lectura (Vercel)
  const uploadsDir = process.env.VERCEL ? "/tmp/uploads" : path.join(__dirname, "..", "uploads");
  try {
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
  } catch (err) {
    console.warn("⚠️ No se pudo crear directorio uploads:", err.message);
  }

  storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      cb(null, file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname));
    },
  });
  console.log("📁 Almacenamiento de imágenes configurado en disco local/temporal");
}

// Configuración final del middleware de subida
const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // Tamaño máximo: 5 MB
  fileFilter: fileFilter,
});

// Middleware para manejar errores de multer
const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        message: "El archivo es demasiado grande. Máximo 5MB permitido.",
      });
    }
    if (err.code === "LIMIT_UNEXPECTED_FILE") {
      return res.status(400).json({
        message: "Tipo de archivo no permitido.",
      });
    }
  }
  next(err);
};

// Exportar el objeto multer completo
module.exports = upload;
