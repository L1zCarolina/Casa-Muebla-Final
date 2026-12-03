/**
 * Servidor principal para Casa Muebla Carpintería
 * Este archivo configura y arranca el servidor Express
 */

// Importar todas las dependencias
require("dotenv").config(); // Carga variables de entorno desde un archivo .env
const express = require("express");
const cors = require("cors"); // Ayuda a manejar problemas de seguridad relacionados con solicitudes de diferentes dominios
const morgan = require("morgan"); // Proporciona información sobre las solicitudes HTTP para debugging
const path = require("path");
const fs = require("fs");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

// Importar middleware de error
const errorMiddleware = require("./middlewares/error.middleware");

// Inicializar la aplicación Express
const app = express();

// Configuración de seguridad básica
app.use(
  helmet({
    contentSecurityPolicy: false, // Desactivar para desarrollo, activar en producción
    crossOriginEmbedderPolicy: false, // Permitir carga de recursos externos
  }),
);

// Aplicar rate-limit con mayor tolerancia en desarrollo
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === "production" ? 100 : 1000,
  message: { error: "Demasiadas peticiones, por favor intente más tarde" },
});

// Aplicar limitador a todas las rutas que comienzan con /api
app.use("/api", limiter);

// Configurar CORS
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "*",
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
);

// Configuración de middlewares
app.use(morgan("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Crear directorio de uploads si no existe (compatible con entorno de solo lectura en Vercel)
const uploadsDir = process.env.VERCEL ? "/tmp/uploads" : path.join(__dirname, "uploads");
try {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
} catch (err) {
  console.warn("⚠️ No se pudo crear directorio uploads local:", err.message);
}

// Servir archivos estáticos de la carpeta public y uploads
app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(uploadsDir));

// Importar rutas
const authRouter = require("./routers/auth.routes");
const productosRouter = require("./routers/productos.routes");
const categoriasRouter = require("./routers/categorias.routes");
const pedidosRouter = require("./routers/pedidos.routes");
const detallesPedidosRouter = require("./routers/detalles_pedidos.router");
const proveedoresRouter = require("./routers/proveedores.routes");
const materialesRouter = require("./routers/materiales.router");
const materialesProductoRouter = require("./routers/materiales_producto.router");
const usuariosRouter = require("./routers/usuarios.routes");
const cotizacionesRouter = require("./routers/cotizaciones.router");
const comentariosRouter = require("./routers/comentarios_producto.router");
const comprasProveedorRouter = require("./routers/compras_proveedor.router");
const detallesCompraRouter = require("./routers/detalles_compra.router");
const configuracionRouter = require("./routers/configuracion.router");
const contactosRouter = require("./routers/contactos.router");
const imagenesProductoRouter = require("./routers/imagenes_producto.routes");
const newsletterRouter = require("./routers/newsletter.router");
const pagosRouter = require("./routers/pagos.router");

// Configurar rutas API
app.use("/api/auth", authRouter);
app.use("/api/productos", productosRouter);
app.use("/api/categorias", categoriasRouter);
app.use("/api/pedidos", pedidosRouter);
app.use("/api/detalles-pedidos", detallesPedidosRouter);
app.use("/api/proveedores", proveedoresRouter);
app.use("/api/materiales", materialesRouter);
app.use("/api/materiales-producto", materialesProductoRouter);
app.use("/api/usuarios", usuariosRouter);
app.use("/api/cotizaciones", cotizacionesRouter);
app.use("/api/comentarios-producto", comentariosRouter);
app.use("/api/compras-proveedor", comprasProveedorRouter);
app.use("/api/detalles-compra", detallesCompraRouter);
app.use("/api/configuracion", configuracionRouter);
app.use("/api/contactos", contactosRouter);
app.use("/api/imagenes-producto", imagenesProductoRouter);
app.use("/api/newsletter", newsletterRouter);
app.use("/api/pagos", pagosRouter);

// Manejo de error 404 explícito para la API antes del fallback HTML
app.use("/api/*splat", (req, res) => {
  res.status(404).json({ error: "Ruta de API no encontrada" });
});

// Ruta fallback solo para la navegación del frontend (SPA)
app.get("/*splat", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Middleware de manejo de errores (después de todas las rutas)
app.use(errorMiddleware);

// Iniciar servidor solo en entorno local (en Vercel se exporta app)
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 3001;
  app.listen(PORT, () => {
    console.log(`✅ Servidor corriendo en http://localhost:${PORT}`);
    console.log(`🌍 Ambiente: ${process.env.NODE_ENV || "desarrollo"}`);
    console.log(`📁 Archivos estáticos: ${path.join(__dirname, "public")}`);
    console.log(`📤 Directorio de uploads: ${uploadsDir}`);
  });
}

// Manejo de errores no capturados
process.on("uncaughtException", (error) => {
  console.error("❌ Error no capturado:", error);
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("❌ Promesa rechazada no manejada:", reason);
});

// Exportar app para Vercel
module.exports = app;
