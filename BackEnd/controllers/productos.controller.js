    /// CONTROLADORES DEL MODULO ///

    const db = require("../db/db")
    
    // Función auxiliar para obtener URL de Cloudinary o nombre de archivo local
    const obtenerUrlImagen = (file) => {
        if (!file) return null;
        return file.path && file.path.startsWith("http") ? file.path : file.filename;
    };

    //// METODO GET  /////

    // Para todos los productos
    const allProducts = (req, res) => {
    const sql = "SELECT * FROM productos ORDER BY id_producto DESC"
    db.query(sql, (error, rows) => {
        if (error) {
        console.error("Error en allProducts:", error)
        return res.status(500).json({ error: "ERROR: Intente mas tarde por favor" })
        }

        // ← ASEGURAR QUE SIEMPRE SE ENVÍE ARRAY
        const productos = Array.isArray(rows) ? rows : []
        console.log(`Enviando ${productos.length} productos`)
        res.json(productos)
    })
    }

    // Para un producto
    const showProduct = (req, res) => {
    const { id } = req.params
    const sql = "SELECT * FROM productos WHERE id_producto = ?"
    db.query(sql, [id], (error, rows) => {
        if (error) {
        console.error("Error en showProduct:", error)
        return res.status(500).json({ error: "ERROR: Intente mas tarde por favor" })
        }
        if (rows.length == 0) {
        return res.status(404).send({ error: "ERROR: No existe el producto buscado" })
        }
        res.json(rows[0])
    })
    }

    //// METODO POST  ////
    const storeProduct = (req, res) => {
        console.log("=== CREAR PRODUCTO ===");
        const { nombre_producto, descripcion_producto, precio, stock, id_categoria } = req.body;
        const imagen_producto = obtenerUrlImagen(req.file);  
    
        // Validación básica permitiendo stock = 0 (comprueba ausencia o cadena vacía)
        if (
            !nombre_producto?.trim() ||
            !descripcion_producto?.trim() ||
            precio === undefined || precio === "" ||
            stock === undefined || stock === "" ||
            !id_categoria
        ) {
            return res.status(400).json({
            error: "Por favor, complete todos los campos obligatorios del formulario.",
            });
        }

    // Verificar si ya existe un producto con el mismo nombre
        const checkDupSql = "SELECT id_producto FROM productos WHERE LOWER(TRIM(nombre_producto)) = LOWER(TRIM(?))";
        db.query(checkDupSql, [nombre_producto], (dupErr, dupRows) => {
        if (dupErr) {
            console.error("Error al verificar duplicados:", dupErr);
            return res.status(500).json({ error: "Error al verificar duplicados" });
        }

        if (dupRows.length > 0) {
            return res.status(409).json({ error: "Ya existe un producto con ese nombre." });
        }

        db.query("INSERT IGNORE INTO categorias (id_categoria, nombre_categoria) VALUES (1,'Sillas'),(2,'Mesas'),(3,'Muebles de sala'),(4,'Muebles de comedor'),(5,'Muebles de dormitorio'),(6,'Muebles de oficina'),(7,'Muebles de cocina'),(8,'Muebles de baño'),(9,'Exterior / Jardín'),(10,'A medida / Otros')", () => {
        const sql = "INSERT INTO productos (nombre_producto, descripcion_producto, precio, stock, id_categoria, imagen_producto) VALUES (?,?,?,?,?,?)";

        db.query(
            sql,
            [nombre_producto.trim(), descripcion_producto.trim(), precio, stock, id_categoria, imagen_producto],
            (error, result) => {
            if (error) {
                console.error("Error al crear producto:", error);
                return res.status(500).json({
                error: "ERROR: " + (error.sqlMessage || error.message || "No se pudo agregar el producto"),
                });
            }

            const producto = {
                id_producto: result.insertId,
                nombre_producto: nombre_producto.trim(),
                descripcion_producto: descripcion_producto.trim(),
                precio: Number.parseFloat(precio),
                stock: Number.parseInt(stock, 10),
                id_categoria: Number.parseInt(id_categoria, 10),
                imagen_producto,
                destacado: false,
                activo: true,
            };

            console.log("Producto creado exitosamente:", producto);
            res.status(201).json({
                mensaje: "✅ Producto creado exitosamente",
                producto,
            });
            }
        );
        });
        });
    };

    //// METODO PUT  ////
    const updateProduct = (req, res) => {
        console.log("=== ACTUALIZAR PRODUCTO ===");
        const { id } = req.params;
        const { nombre_producto, descripcion_producto, precio, stock, id_categoria } = req.body;

        // Verificar que el producto existe antes de actualizar
        const checkSql = "SELECT * FROM productos WHERE id_producto = ?";
        db.query(checkSql, [id], (checkError, checkResults) => {
        if (checkError) {
            console.error("Error al verificar producto:", checkError);
            return res.status(500).json({ error: "Error al verificar producto" });
        }

        if (checkResults.length === 0) {
            return res.status(404).json({ error: "Producto no encontrado" });
        }

        const productoExistente = checkResults[0];
        const nuevoNombre = nombre_producto !== undefined && nombre_producto !== ""
            ? nombre_producto.trim()
            : productoExistente.nombre_producto;

        // Verificar que el nuevo nombre no pertenezca a otro producto distinto
        const checkDupSql =
            "SELECT id_producto FROM productos WHERE LOWER(TRIM(nombre_producto)) = LOWER(TRIM(?)) AND id_producto != ?";

        db.query(checkDupSql, [nuevoNombre, id], (dupErr, dupRows) => {
            if (dupErr) {
            console.error("Error al verificar duplicados en edición:", dupErr);
            return res.status(500).json({ error: "Error al verificar duplicados" });
            }

            if (dupRows.length > 0) {
            return res.status(409).json({ error: "Ya existe otro producto con ese nombre." });
            }

            const imagen_producto = req.file ? obtenerUrlImagen(req.file) : productoExistente.imagen_producto;
            const nuevaDescripcion = descripcion_producto !== undefined && descripcion_producto !== ""
            ? descripcion_producto.trim()
            : productoExistente.descripcion_producto;
            const nuevoPrecio = precio !== undefined && precio !== "" ? precio : productoExistente.precio;
            // Permite actualizar stock a 0 sin perder el valor
            const nuevoStock = stock !== undefined && stock !== "" ? stock : productoExistente.stock;
            const nuevaCategoria = id_categoria !== undefined && id_categoria !== ""
            ? id_categoria
            : productoExistente.id_categoria;

            const updateSql =
            "UPDATE productos SET nombre_producto = ?, descripcion_producto = ?, precio = ?, stock = ?, id_categoria = ?, imagen_producto = ? WHERE id_producto = ?";

            db.query(
            updateSql,
            [nuevoNombre, nuevaDescripcion, nuevoPrecio, nuevoStock, nuevaCategoria, imagen_producto, id],
            (error, result) => {
                if (error) {
                console.error("Error al actualizar producto:", error);
                return res.status(500).json({ error: "ERROR: No se pudo actualizar el producto" });
                }

                if (result.affectedRows === 0) {
                return res.status(404).json({ error: "ERROR: El producto a modificar no existe" });
                }

                const productoActualizado = {
                id_producto: Number.parseInt(id, 10),
                nombre_producto: nuevoNombre,
                descripcion_producto: nuevaDescripcion,
                precio: Number.parseFloat(nuevoPrecio),
                stock: Number.parseInt(nuevoStock, 10),
                id_categoria: Number.parseInt(nuevaCategoria, 10),
                imagen_producto,
                };

                console.log("Producto actualizado exitosamente:", productoActualizado);
                res.json({
                mensaje: "✅ Producto actualizado exitosamente",
                producto: productoActualizado,
                });
            }
            );
        });
        });
    };

    //// METODO DELETE ////
    const destroyProduct = (req, res) => {
    const { id } = req.params
    const sql = "DELETE FROM productos WHERE id_producto = ?"
    db.query(sql, [id], (error, result) => {
        if (error) {
        console.error("Error al eliminar producto:", error)
        return res.status(500).json({ error: "ERROR: Intente mas tarde por favor" })
        }
        if (result.affectedRows == 0) {
        return res.status(404).send({ error: "ERROR: El producto a borrar no existe" })
        }
        res.json({ mensaje: "Producto Eliminado Correctamente" })
    })
    }

    // EXPORTAR DEL MODULO TODAS LAS FUNCIONES
    module.exports = {
        allProducts,
        showProduct,
        storeProduct,
        updateProduct,
        destroyProduct,
    }
