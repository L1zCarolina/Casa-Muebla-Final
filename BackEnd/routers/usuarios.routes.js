const express = require("express");
const router = express.Router();
const usuariosController = require("../controllers/usuarios.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const upload = require("../middlewares/upload.middleware");

// Operaciones CRUD de Administración (Todas protegidas)
router.get("/", authMiddleware, usuariosController.allUsers);
router.get("/:id_usuario", authMiddleware, usuariosController.showUser);
router.post("/", authMiddleware, upload.single("foto_perfil"), usuariosController.storeUser); // Añadido auth para evitar brechas
router.put("/:id_usuario", authMiddleware, upload.single("foto_perfil"), usuariosController.updateUser);
router.patch("/:id_usuario", authMiddleware, upload.single("foto_perfil"), usuariosController.updatePartialUser);
router.delete("/:id_usuario", authMiddleware, usuariosController.destroyUser);

module.exports = router;