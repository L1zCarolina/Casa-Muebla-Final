/**
 * Middleware para manejo centralizado de errores
 * Este middleware captura y formatea todos los errores de la aplicación
 */

// Middleware de manejo de errores
const errorMiddleware = (err, req, res, next) => {
  // Determinar el código de estado HTTP
  const statusCode = err.statusCode || 500;

  // Registrar el error en la consola
  console.error(`❌ Error ${statusCode}: ${err.message}`)
  if (process.env.NODE_ENV !== "production") {
    console.error(err.stack);
  };

  // Preparar la respuesta de error
  const errorResponse = {
    error: true,
    message: err.message || "Error interno del servidor",
    ...(process.env.NODE_ENV !== "production" && { stack: err.stack }),
  };

  // Enviar respuesta al cliente
  res.status(statusCode).json(errorResponse);
};

module.exports = errorMiddleware;
