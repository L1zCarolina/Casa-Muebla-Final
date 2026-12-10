/// RUTAS DEL MODULO DE PRODUCTOS ///
const express = require("express");
const router = express.Router();
const controller = require("../controllers/productos.controller");
const upload = require("../middlewares/upload.middleware");
const authMiddleware = require("../middlewares/auth.middleware");

//// METODO GET (Públicos) /////
// Para todos los productos
router.get("/", controller.allProducts)
// Para un producto
router.get("/:id", controller.showProduct)

//// METODOS ADMINISTRATIVOS (Protegidos) ////
//// METODO POST  ////
router.post("/", authMiddleware, upload.array("imagen_producto", 10), controller.storeProduct)

//// METODO PUT  ////
router.put("/:id", authMiddleware, upload.array("imagen_producto", 10), controller.updateProduct)

//// METODO DELETE ////
router.delete("/:id", authMiddleware, controller.destroyProduct)

// EXPORTAR ROUTERS
module.exports = router
