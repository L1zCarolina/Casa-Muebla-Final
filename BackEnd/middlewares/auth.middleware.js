const jwt = require("jsonwebtoken");

module.exports = (req, res, next) => {
  try {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.startsWith("Bearer ") ? authHeader.split(" ")[1] : null;

    if (!token) {
      return res.status(401).json({ auth: false, message: "Acceso denegado. Token no provisto." });
    }

    jwt.verify(token, process.env.SECRET_KEY || process.env.JWT_SECRET || process.env.SECRET_KEY || "casa_muebla_secret_2024", (err, decoded) => {
      if (err) {
        return res.status(403).json({ auth: false, message: "Token inválido o vencido." });
      }

      req.userId = decoded.id_usuario;
      req.user = {
        id_usuario: decoded.id_usuario,
        nombre_usuario: decoded.nombre_usuario,
        email_usuario: decoded.email_usuario,
        rol: decoded.rol,
      };

      next();
    });
  } catch (error) {
    console.error("Error en middleware de autenticación:", error);
    res.status(500).json({ auth: false, message: "Error al autenticar usuario" });
  }
};