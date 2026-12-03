/**
 * Servidor principal para Casa Muebla Carpintería
 * Este archivo configura y arranca el servidor Express
 */

// Importar todas las dependencias
require("dotenv").config(); // Carga variables de entorno desde un archivo .env
const express = require("express");
const cors = require("cors"); //ayuda a manejar problemas de seguridad relacionados con solicitudes de diferentes dominios.
const morgan = require("morgan"); //proporciona información valiosa sobre las solicitudes que llegan a tu API, lo que es crucial para el desarrollo y la depuración.
const path = require("path");
const fs = require("fs");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

// Importar middleware de error
const errorMiddleware = require("./middlewares/error.middleware"); // Importar middleware de error (si existe)

// Inicializar la aplicación Express
const app = express();

// Configuración de seguridad básica
app.use(
  helmet({
    contentSecurityPolicy: false, // Desactivar para desarrollo, activar en producción
    crossOriginEmbedderPolicy: false, // Permitir carga de recursos externos
  }),
);

// Aplicar rate-limit con exclusión o mayor tolerancia en desarrollo
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === "production" ? 100 : 1000, // Aumentado para testing
  message: { error: "Demasiadas peticiones, por favor intente más tarde" },
});

// Aplicar limitador a todas las rutas que comienzan con /api
app.use("/api", limiter);

// Configurar CORS
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "*", // En producción, especificar dominios permitidos
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
);

// Configuración de middlewares
app.use(morgan("dev")); // Registra las solicitudes HTTP para debugging
app.use(express.json()); // Parsear solicitudes con payloads JSON
app.use(express.urlencoded({ extended: false })); // Parsear solicitudes con payloads codificados en URL

// Crear directorio de uploads si no existe
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// ✅ Servir archivos estáticos de la carpeta public
app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));;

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
app.get("*splat", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Middleware de manejo de errores (que debe estar después de todas las rutas)
app.use(errorMiddleware);

// Iniciar servidor
const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  console.log(`✅ Servidor corriendo en http://localhost:${PORT}`);
  console.log(`🌍 Ambiente: ${process.env.NODE_ENV || "desarrollo"}`);
  console.log(`📁 Archivos estáticos: ${path.join(__dirname, "public")}`);
  console.log(`📤 Directorio de uploads: ${uploadsDir}`);
});

// Manejo de errores no capturados
process.on("uncaughtException", (error) => {
  console.error("❌ Error no capturado:", error);
  // En producción, aquí se podría enviar el error a un servicio de monitoreo
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("❌ Promesa rechazada no manejada:", reason);
  // En producción, aquí se podría enviar el error a un servicio de monitoreo
});
