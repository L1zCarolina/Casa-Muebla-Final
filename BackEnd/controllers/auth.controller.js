// controllers/auth.controller.js
// Puente unificado hacia usuarios.controller.js para evitar código duplicado
const usuariosController = require("./usuarios.controller");

module.exports = {
  register: usuariosController.register,
  login: usuariosController.login,
  getMe: usuariosController.getMe,
  verifyToken: usuariosController.verifyTokenResponse,
  verifyAuthorizationCode: usuariosController.verifyAuthorizationCode,
  verificarCodigo: usuariosController.verifyAuthorizationCode,
  changePassword: usuariosController.changePassword,
  cambiarPassword: usuariosController.changePassword,
};
