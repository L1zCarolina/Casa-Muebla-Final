
const express = require("express");
const router = express.Router();
const controller = require("../controllers/imagenes_producto.controller");
const upload = require("../middlewares/upload.middleware"); // reutiliza multer
const authMiddleware = require("../middlewares/auth.middleware");

//// GET (público)
router.get('/:id_producto', controller.allImages);

//// POST (protegido)
router.post('/', authMiddleware, upload.array('imagenes', 5), controller.storeImages);

//// DELETE (protegido)
router.delete('/:id', authMiddleware, controller.destroyImage);

module.exports = router;
