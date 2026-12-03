const express = require("express");
const router = express.Router();
const controller = require("../controllers/usuarios.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const upload = require("../middlewares/upload.middleware");

// Endpoints Públicos
router.post("/register", upload.single("foto_perfil"), controller.register);
router.post("/login", controller.login);
router.post("/verify-code", controller.verifyAuthorizationCode);

// Endpoints Protegidos
router.post("/change-password", authMiddleware, controller.changePassword);
router.get("/me", authMiddleware, controller.getMe);
router.get("/verify", authMiddleware, controller.verifyTokenResponse);
router.get("/protected", authMiddleware, (req, res) => {
  res.status(200).send(`Hola Usuario ${req.userId}`);
});

module.exports = router;