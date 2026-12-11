const db = require("../db/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const fs = require("fs");
const path = require("path");

// Códigos de autorización para roles especiales
const JWT_SECRET = process.env.JWT_SECRET || process.env.SECRET_KEY || "casa_muebla_secret_2024";
const AUTHORIZATION_CODES = {
  empleado: process.env.EMP_CODE || "EMP2024",
  admin: process.env.ADMIN_CODE || "ADM2024",
};
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

// Verificador auxiliar de permisos de administrador
const esAdmin = (req, res) => {
  if (!req.user || req.user.rol !== "admin") {
    res.status(403).json({ error: "Acceso denegado: se requiere rol de administrador." });
    return false;
  }
  return true;
};


// Función auxiliar para eliminar archivos de forma segura 
const eliminarArchivoSeguro = (fileName) => {
  if (fileName) {
    const fullPath = path.join(__dirname, "..", "uploads", fileName); 
    if (fs.existsSync(fullPath)) { 
      fs.unlink(fullPath, (err) => { 
        if (err && err.code !== "ENOENT") {
          console.error("Error al eliminar archivo:", err.message);
        }
      });
    }
  }
};

// ==========================================
// 1. CONTROLADORES DE AUTENTICACIÓN (AUTH)
// ==========================================

// Registro de usuario
const register = (req, res) => {
  try {
    const { nombre_usuario, email_usuario, password, rol } = req.body;
    const foto_perfil = req.file ? (req.file.path && req.file.path.startsWith("http") ? req.file.path : (req.file.path && req.file.path.startsWith("http") ? req.file.path : req.file.filename)) : null;

    if (!nombre_usuario || !email_usuario || !password) {
      if (foto_perfil) eliminarArchivoSeguro(foto_perfil);
      return res.status(400).json({ message: "Todos los campos son obligatorios" });
    }

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
    if (!passwordRegex.test(password)) {
      if (foto_perfil) eliminarArchivoSeguro(foto_perfil);
      return res.status(400).json({
        message: "La contraseña debe tener al menos 8 caracteres, incluir mayúsculas, minúsculas y números",
      });
    }

    db.query("SELECT id_usuario FROM usuarios WHERE email_usuario = ?", [email_usuario], (checkError, checkResults) => {
      if (checkError) {
        if (foto_perfil) eliminarArchivoSeguro(foto_perfil);
        return res.status(500).json({ message: "Error al verificar usuario existente", error: checkError.message });
      }

      if (checkResults.length > 0) {
        if (foto_perfil) eliminarArchivoSeguro(foto_perfil);
        return res.status(409).json({
          message: "Este correo electrónico ya está registrado. ¿Ya tienes cuenta? Inicia sesión.",
        });
      }

      const hash = bcrypt.hashSync(password, 10);
      const rolFinal = rol || "cliente";

      if (rolFinal === "admin" || rolFinal === "empleado") {
        const codigo = req.body.codigo_autorizacion;
        if (!codigo || AUTHORIZATION_CODES[rolFinal] !== codigo) {
          if (foto_perfil) eliminarArchivoSeguro(foto_perfil);
          return res.status(401).json({ message: "Código de autorización inválido para el rol solicitado" });
        }
      }

      const sql = "INSERT INTO usuarios (nombre_usuario, email_usuario, password, rol, foto_perfil) VALUES (?,?,?,?,?)";
      db.query(sql, [nombre_usuario, email_usuario, hash, rolFinal, foto_perfil], (error, result) => {
        if (error) {
          if (foto_perfil) eliminarArchivoSeguro(foto_perfil);
          return res.status(500).json({ message: "No se pudo registrar el usuario", error: error.message });
        }

        const token = jwt.sign(
          { id_usuario: result.insertId, nombre_usuario, email_usuario, rol: rolFinal, foto_perfil },
          JWT_SECRET,
          { expiresIn: "24h" }
        );

        res.status(201).json({
          auth: true,
          token,
          usuario: { id_usuario: result.insertId, nombre_usuario, email_usuario, rol: rolFinal, foto_perfil }
        });
      });
    });
  } catch (error) {
    res.status(500).json({ message: "Error interno del servidor", error: error.message });
  }
};

// Inicio de sesión
const login = (req, res) => {
  try {
    const { email_usuario, password } = req.body;

    if (!email_usuario || !password) {
      return res.status(400).json({ message: "Email y contraseña son obligatorios" });
    }

    const sql = "SELECT * FROM usuarios WHERE email_usuario = ?";
    db.query(sql, [email_usuario], (error, results) => {
      if (error) return res.status(500).json({ message: "Error al intentar iniciar sesión", error: error.message });
      if (results.length === 0) return res.status(404).json({ message: "Usuario no encontrado" });

      const user = results[0];
      const passwordIsValid = bcrypt.compareSync(password, user.password);

      if (!passwordIsValid) {
        return res.status(401).json({ auth: false, token: null, message: "Contraseña incorrecta" });
      }

      const token = jwt.sign(
        { id_usuario: user.id_usuario, nombre_usuario: user.nombre_usuario, email_usuario: user.email_usuario, rol: user.rol, foto_perfil: user.foto_perfil },
        JWT_SECRET,
        { expiresIn: "24h" }
      );

      res.json({
        auth: true,
        token,
        usuario: { id_usuario: user.id_usuario, nombre_usuario: user.nombre_usuario, email_usuario: user.email_usuario, rol: user.rol, foto_perfil: user.foto_perfil }
      });
    });
  } catch (error) {
    res.status(500).json({ message: "Error interno del servidor", error: error.message });
  }
};

// Obtener información del usuario autenticado (/me)
const getMe = (req, res) => {
  const sql = "SELECT id_usuario, nombre_usuario, email_usuario, rol, foto_perfil FROM usuarios WHERE id_usuario = ?";
  db.query(sql, [req.userId], (error, results) => {
    if (error) return res.status(500).json({ message: "Error al obtener datos del usuario", error: error.message });
    if (results.length === 0) return res.status(404).json({ message: "Usuario no encontrado." });
    res.json(results[0]);
  });
};

// Verificar Token
const verifyTokenResponse = (req, res) => {
  res.status(200).json({ auth: true, message: "Token válido", user: req.user });
};

// Verificar código de autorización
const verifyAuthorizationCode = (req, res) => {
  const { rol, codigo } = req.body;
  if (!rol || !codigo) return res.status(400).json({ message: "Rol y código son requeridos" });

  if (AUTHORIZATION_CODES[rol] === codigo) {
    return res.json({ valid: true, message: "Código válido" });
  } else {
    return res.status(401).json({ valid: false, message: "Código de autorización inválido" });
  }
};

// Cambiar contraseña unificado
const changePassword = (req, res) => {
  const { password_actual, password_nueva } = req.body;

  if (!password_actual || !password_nueva) {
    return res.status(400).json({ message: "Ambas contraseñas son obligatorias" });
  }
  if (!PASSWORD_REGEX.test(password_nueva)) {
    return res.status(400).json({ message: "La nueva contraseña debe tener al menos 8 caracteres, mayúscula, minúscula y número" });
  }
  

  db.query("SELECT password FROM usuarios WHERE id_usuario = ?", [req.userId], (error, results) => {
    if (error || results.length === 0) return res.status(500).json({ message: "Error al buscar el usuario" });

    const passwordIsValid = bcrypt.compareSync(password_actual, results[0].password);
    if (!passwordIsValid) return res.status(401).json({ message: "Contraseña actual incorrecta" });

    const hash = bcrypt.hashSync(password_nueva, 10);
    db.query("UPDATE usuarios SET password = ? WHERE id_usuario = ?", [hash, req.userId], (updateError) => {
      if (updateError) return res.status(500).json({ message: "Error al actualizar la contraseña" });
      res.json({ message: "Contraseña actualizada correctamente" });
    });
  });
};

// ==========================================
// 2. CONTROLADORES CRUD DE ADMINISTRACIÓN
// ==========================================

const allUsers = (req, res) => {
  if (!esAdmin(req, res)) return;

  const sql = "SELECT id_usuario, nombre_usuario, email_usuario, fecha_registro, foto_perfil, rol, activo FROM usuarios";
  db.query(sql, (error, rows) => {
    if (error) return res.status(500).json({ error: "Error al obtener los usuarios" });
    res.json(rows);
  });
};

const showUser = (req, res) => {
  if (!esAdmin(req, res)) return;

  const { id_usuario } = req.params;
  const sql = "SELECT id_usuario, nombre_usuario, email_usuario, fecha_registro, foto_perfil, rol, activo FROM usuarios WHERE id_usuario = ?";
  db.query(sql, [id_usuario], (error, rows) => {
    if (error) return res.status(500).json({ error: "Error al obtener el usuario" });
    if (rows.length === 0) return res.status(404).json({ error: "Usuario no encontrado" });
    res.json(rows[0]);
  });
};

const storeUser = (req, res) => {
  if (!esAdmin(req, res)) return;

  const foto_perfil = req.file ? (req.file.path && req.file.path.startsWith("http") ? req.file.path : (req.file.path && req.file.path.startsWith("http") ? req.file.path : req.file.filename)) : null;
  const { nombre_usuario, email_usuario, password, rol = "cliente" } = req.body;

  if (!nombre_usuario || !email_usuario || !password) {
    if (foto_perfil) eliminarArchivoSeguro(foto_perfil);
    return res.status(400).json({ error: "Campos incompletos" });
  }

  bcrypt.hash(password, 10, (err, hashedPassword) => {
    if (err) return res.status(500).json({ error: "Error al encriptar la contraseña" });

    const sql = "INSERT INTO usuarios (nombre_usuario, email_usuario, password, foto_perfil, rol) VALUES (?, ?, ?, ?, ?)";
    db.query(sql, [nombre_usuario, email_usuario, hashedPassword, foto_perfil, rol], (error, result) => {
      if (error) {
        if (foto_perfil) eliminarArchivoSeguro(foto_perfil);
        return res.status(500).json({ error: "Error al registrar el usuario. Verifique duplicados." });
      }
      res.status(201).json({ id_usuario: result.insertId, nombre_usuario, email_usuario, rol, foto_perfil });
    });
  });
};

const updateUser = (req, res) => {
  if (!esAdmin(req, res)) return;
  const { id_usuario } = req.params;
  const { nombre_usuario, email_usuario, password, rol, activo = 1 } = req.body;
  const foto_perfil = req.file ? (req.file.path && req.file.path.startsWith("http") ? req.file.path : req.file.filename) : null;

  if (!nombre_usuario || !email_usuario || !rol) {
    if (foto_perfil) eliminarArchivoSeguro(foto_perfil);
    return res.status(400).json({ error: "Nombre, email y rol son obligatorios." });
  }

  const ejecutarUpdate = (hashedPassword) => {
    let campos = ["nombre_usuario=?", "email_usuario=?", "rol=?", "activo=?"];
    let valores = [nombre_usuario, email_usuario, rol, activo];

    if (hashedPassword) {
      campos.push("password=?");
      valores.push(hashedPassword);
    }
    if (foto_perfil) {
      campos.push("foto_perfil=?");
      valores.push(foto_perfil);
    }
    valores.push(id_usuario);

    const sql = `UPDATE usuarios SET ${campos.join(", ")} WHERE id_usuario=?`;
    db.query(sql, valores, (error, result) => {
      if (error) return res.status(500).json({ error: "Error al actualizar el usuario" });
      if (result.affectedRows === 0) return res.status(404).json({ error: "Usuario no encontrado" });
      res.json({ id_usuario, nombre_usuario, email_usuario, rol, activo });
    });
  };

  if (password && password.trim() !== "") {
    if (!PASSWORD_REGEX.test(password)) {
      return res.status(400).json({ error: "La contraseña debe tener 8+ caracteres, mayúscula, minúscula y número" });
    }
    bcrypt.hash(password, 10, (err, hash) => {
      if (err) return res.status(500).json({ error: "Error al encriptar la contraseña" });
      ejecutarUpdate(hash);
    });
  } else {
    ejecutarUpdate(null);
  }
};

const updatePartialUser = (req, res) => {
  if (!esAdmin(req, res)) return;

  const { id_usuario } = req.params;
  const { nombre_usuario, email_usuario, password, rol, activo } = req.body;
  const foto_perfil = req.file ? (req.file.path && req.file.path.startsWith("http") ? req.file.path : (req.file.path && req.file.path.startsWith("http") ? req.file.path : req.file.filename)) : null;

  // Construcción dinámica de campos para simular PATCH correctamente
  let queryParts = [];
  let values = [];

  if (nombre_usuario) { queryParts.push("nombre_usuario=?"); values.push(nombre_usuario); }
  if (email_usuario) { queryParts.push("email_usuario=?"); values.push(email_usuario); }
  if (foto_perfil) { queryParts.push("foto_perfil=?"); values.push(foto_perfil); }
  if (rol) { queryParts.push("rol=?"); values.push(rol); }
  if (password && password.trim() !== "") { queryParts.push("password=?"); values.push(bcrypt.hashSync(password, 10)); }
  if (activo !== undefined) { queryParts.push("activo=?"); values.push(activo); }

  if (queryParts.length === 0) return res.status(400).json({ error: "No hay campos para actualizar" });

  values.push(id_usuario);
  const sql = `UPDATE usuarios SET ${queryParts.join(", ")} WHERE id_usuario=?`;

  db.query(sql, values, (error, result) => {
    if (error) return res.status(500).json({ error: "Error al actualizar parcialmente" });
    if (result.affectedRows === 0) return res.status(404).json({ error: "Usuario no encontrado" });
    res.json({ message: "Usuario actualizado parcialmente", id_usuario, ...(nombre_usuario && { nombre_usuario }), ...(email_usuario && { email_usuario }), ...(foto_perfil && { foto_perfil }) });
  });
};

const destroyUser = (req, res) => {
  if (!esAdmin(req, res)) return;

  const { id_usuario } = req.params;
  const sql = "DELETE FROM usuarios WHERE id_usuario=?";
  db.query(sql, [id_usuario], (error, result) => {
    if (error) return res.status(500).json({ error: "Error al eliminar el usuario" });
    if (result.affectedRows === 0) return res.status(404).json({ error: "Usuario no encontrado" });
    res.json({ mensaje: "Usuario eliminado" });
  });
};

module.exports = {
  register, login, getMe, verifyTokenResponse, verifyAuthorizationCode, changePassword,
  allUsers, showUser, storeUser, updateUser, updatePartialUser, destroyUser
};