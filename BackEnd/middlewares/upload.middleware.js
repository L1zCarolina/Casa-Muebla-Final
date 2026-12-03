//Este archivo se encargará de manejar la subida de imágenes con multer y facilitará la gestión de las fotos de perfil.
const multer = require("multer")
const path = require("path")
const fs = require("fs")

console.log("=== CARGANDO UPLOAD MIDDLEWARE ===")
console.log("Multer importado:", typeof multer)

const uploadsDir = path.join(__dirname, "..", "uploads")
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true })
  console.log("Directorio uploads creado")
}

// Configuración de almacenamiento para multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir) // Carpeta donde se guardan las imágenes
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9)
    cb(null, file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname))
  },
})

// Filtrar archivos permitidos (solo imágenes)
const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"]
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true)
  } else {
    cb(new Error("Formato de archivo no permitido. Solo se aceptan imágenes."), false)
  }
}

// Configuración final del middleware de subida
const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // Tamaño máximo de archivo: 5 MB
  fileFilter: fileFilter,
})

// Middleware para manejar errores de multer
const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        message: "El archivo es demasiado grande. Máximo 5MB permitido.",
      })
    }
    if (err.code === "LIMIT_UNEXPECTED_FILE") {
      return res.status(400).json({
        message: "Tipo de archivo no permitido.",
      })
    }
  }
  next(err)
}


console.log("Upload creado:", typeof upload)
console.log("Upload.single existe:", typeof upload.single)

// EXPORTAR EL OBJETO MULTER COMPLETO
module.exports = upload
