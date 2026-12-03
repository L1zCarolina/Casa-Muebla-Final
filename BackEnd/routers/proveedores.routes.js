/**
 * Router para gestionar las rutas de proveedores
 * Todas las rutas son públicas para facilitar el uso
 */

/// RUTAS DEL MODULO ///
const express = require("express");
const router = express.Router();
const controller = require("../controllers/proveedores.controller");
const authMiddleware = require("../middlewares/auth.middleware");


/// METODO GET  /// 
// Obtener todos los proveedores
router.get('/', controller.allSuppliers);
// Obtener un proveedor específico
router.get('/:id', controller.showSupplier);
// Obtener solo proveedores activos
router.get('/activos', controller.getActiveSuppliers);
// Obtener un proveedor específico
router.get('/:id', controller.showSupplier);

/// METODO POST  /// 
// Crear nuevo proveedor
router.post("/", authMiddleware, controller.storeSupplier);

/// METODO PUT  /// 
// Actualizar proveedor
router.put("/:id", authMiddleware, controller.updateSupplier);

/// METODO DELETE ///
// Eliminar proveedor
router.delete("/:id", authMiddleware, controller.destroySupplier);

// EXPORTAR ROUTERS
module.exports = router;