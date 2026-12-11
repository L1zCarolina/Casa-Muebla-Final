/**
 * Controlador para gestionar los proveedores de materiales
 * TODOS LOS CAMPOS SON OBLIGATORIOS según nueva estructura de BD
 * Tabla: proveedores
 */

/// CONTROLADORES DEL MODULO ///
    const pool = require("../db/db");

    //// METODO GET  /////

    /**
     * Obtiene todos los proveedores activos e inactivos
     * Endpoint: GET /api/proveedores
     */
    const allSuppliers = (req, res) => {
        const sql = "SELECT * FROM proveedores ORDER BY nombre_proveedor ASC"

        pool.query(sql, (error, rows) => {
            if (error) {
            console.error("❌ Error al obtener proveedores:", error)
            return res.status(500).json({ error: "ERROR: Intente mas tarde por favor" })
            }

            console.log(`✅ Proveedores obtenidos: ${rows.length} registros`)
            res.json(rows)
        })
    }

    /**
     * Obtiene un proveedor específico por ID
     * Endpoint: GET /api/proveedores/:id
     */
    const showSupplier = (req, res) => {
        const { id } = req.params
        const sql = "SELECT * FROM proveedores WHERE id_proveedor = ?"

        pool.query(sql, [id], (error, rows) => {
            if (error) {
            console.error("❌ Error al obtener proveedor:", error)
            return res.status(500).json({ error: "ERROR: Intente mas tarde por favor" })
            }

            if (rows.length === 0) {
            return res.status(404).json({ error: "ERROR: No existe el proveedor buscado" })
            }

            console.log(`✅ Proveedor encontrado: ${rows[0].nombre_proveedor}`)
            res.json(rows[0])
        })
    }

    //// METODO POST  ////

    /**
     * Crea un nuevo proveedor
     * Endpoint: POST /api/proveedores
     * TODOS LOS CAMPOS SON OBLIGATORIOS
     */
    const storeSupplier = (req, res) => {
        const { nombre_proveedor, contacto_nombre, contacto_telefono, contacto_email, direccion, tipo_material, notas, activo } = req.body

    // 🚨 VALIDACIÓN ESTRICTA - TODOS LOS CAMPOS REQUERIDOS
    const camposRequeridos = {
        nombre_proveedor: "Nombre del Proveedor",
        contacto_nombre: "Nombre de Contacto",
        contacto_telefono: "Teléfono",
        contacto_email: "Email",
        direccion: "Dirección",
        tipo_material: "Tipo de Material",
    }

    // Verificar que todos los campos estén presentes y no vacíos
    for (const [campo, nombreAmigable] of Object.entries(camposRequeridos)) {
        const valor = req.body[campo]
        if (!valor || valor.toString().trim() === "") {
        return res.status(400).json({
            error: `ERROR: El campo '${nombreAmigable}' es obligatorio`,
            campo_faltante: campo,
        })
        }
    }

    // Validación específica de email
    if (!isValidEmail(contacto_email.trim())) {
        return res.status(400).json({
        error: "ERROR: El formato del email no es válido",
        campo_invalido: "contacto_email",
        })
    }

    // Validación específica de teléfono (solo números, guiones y espacios)
    if (!isValidPhone(contacto_telefono.trim())) {
        return res.status(400).json({
        error: "ERROR: El formato del teléfono no es válido",
        campo_invalido: "contacto_telefono",
        })
    }

    const sql = `
        INSERT INTO proveedores 
        (nombre_proveedor, contacto_nombre, contacto_telefono, contacto_email, direccion, tipo_material, notas, activo) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `

    const valores = [
        nombre_proveedor.trim(),
        contacto_nombre.trim(),
        contacto_telefono.trim(),
        contacto_email.trim(),
        direccion.trim(),
        tipo_material,
        notas ? notas.trim() : null,
        activo !== undefined ? activo : 1
    ]

    pool.query(sql, valores, (error, result) => {
        if (error) {
        console.error("❌ Error al crear proveedor:", error)

        // Manejo específico de errores de BD
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ error: "ERROR: Ya existe un proveedor con ese nombre" })
        }

        if (error.code === "ER_BAD_NULL_ERROR") {
            return res.status(400).json({ error: "ERROR: Todos los campos son obligatorios" })
        }

        return res.status(500).json({ error: "ERROR: No se pudo crear el proveedor" })
        }

        // Construir objeto de respuesta
        const nuevoProveedor = {
        id_proveedor: result.insertId,
        nombre_proveedor: nombre_proveedor.trim(),
        contacto_nombre: contacto_nombre.trim(),
        contacto_telefono: contacto_telefono.trim(),
        contacto_email: contacto_email.trim(),
        direccion: direccion.trim(),
        notas: notas ? notas.trim() : null,
        activo: activo !== undefined ? activo : 1,
        }

        console.log(`✅ Proveedor creado: ${nuevoProveedor.nombre_proveedor} (ID: ${result.insertId})`)

        res.status(201).json({
        mensaje: "Proveedor creado exitosamente",
        proveedor: nuevoProveedor,
        })
    })
    }

    //// METODO PUT  ////

    /**
     * Actualiza un proveedor existente
     * Endpoint: PUT /api/proveedores/:id
     * TODOS LOS CAMPOS SON OBLIGATORIOS
     */
    const updateSupplier = (req, res) => {
    const { id } = req.params
    const { nombre_proveedor, contacto_nombre, contacto_telefono, contacto_email, direccion, tipo_material, notas, activo } = req.body

    // 🚨 VALIDACIÓN ESTRICTA - TODOS LOS CAMPOS REQUERIDOS
    const camposRequeridos = {
        nombre_proveedor: "Nombre del Proveedor",
        contacto_nombre: "Nombre de Contacto",
        contacto_telefono: "Teléfono",
        contacto_email: "Email",
        direccion: "Dirección",
        notas: "Notas",
    }

    // Verificar que todos los campos estén presentes y no vacíos
    for (const [campo, nombreAmigable] of Object.entries(camposRequeridos)) {
        const valor = req.body[campo]
        if (!valor || valor.toString().trim() === "") {
        return res.status(400).json({
            error: `ERROR: El campo '${nombreAmigable}' es obligatorio`,
            campo_faltante: campo,
        })
        }
    }

    // Validaciones específicas
    if (!isValidEmail(contacto_email.trim())) {
        return res.status(400).json({
        error: "ERROR: El formato del email no es válido",
        campo_invalido: "contacto_email",
        })
    }

    function isValidPhone(phone) {
        const phoneRegex = /^[\d\s\-()+]+$/;
        return phoneRegex.test(phone) && phone.length >= 8;
    }

    const sql = `
        UPDATE proveedores 
        SET nombre_proveedor = ?, contacto_nombre = ?, contacto_telefono = ?, 
            contacto_email = ?, direccion = ?, tipo_material = COALESCE(?, tipo_material), notas = ?, activo = ? 
        WHERE id_proveedor = ?
    `

    const valores = [
        nombre_proveedor.trim(),
        contacto_nombre.trim(),
        contacto_telefono.trim(),
        contacto_email.trim(),
        direccion.trim(), tipo_material || null, notas.trim(),
        activo !== undefined ? activo : 1,
        id,
    ]

    pool.query(sql, valores, (error, result) => {
        if (error) {
        console.error("❌ Error al actualizar proveedor:", error)

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ error: "ERROR: Ya existe un proveedor con ese nombre" })
        }

        return res.status(500).json({ error: "ERROR: No se pudo actualizar el proveedor" })
        }

        if (result.affectedRows === 0) {
        return res.status(404).json({ error: "ERROR: El proveedor a modificar no existe" })
        }

        // Construir objeto de respuesta
        const proveedorActualizado = {
        id_proveedor: Number.parseInt(id),
        nombre_proveedor: nombre_proveedor.trim(),
        contacto_nombre: contacto_nombre.trim(),
        contacto_telefono: contacto_telefono.trim(),
        contacto_email: contacto_email.trim(),
        direccion: direccion.trim(),
        notas: notas.trim(),
        activo: activo !== undefined ? activo : 1,
        }

        console.log(`✅ Proveedor actualizado: ${proveedorActualizado.nombre_proveedor} (ID: ${id})`)

        res.json({
        mensaje: "Proveedor actualizado exitosamente",
        proveedor: proveedorActualizado,
        })
    })
    }

    //// METODO DELETE ////

    /**
     * Elimina un proveedor (eliminación física)
     * Endpoint: DELETE /api/proveedores/:id
     */
    const destroySupplier = (req, res) => {
    const { id } = req.params

    // Verificar si el proveedor existe antes de eliminar
    const sqlCheck = "SELECT nombre_proveedor FROM proveedores WHERE id_proveedor = ?"

    pool.query(sqlCheck, [id], (error, rows) => {
        if (error) {
        console.error("❌ Error al verificar proveedor:", error)
        return res.status(500).json({ error: "ERROR: Intente más tarde por favor" })
        }

        if (rows.length === 0) {
        return res.status(404).json({ error: "ERROR: El proveedor a eliminar no existe" })
        }

        const nombreProveedor = rows[0].nombre_proveedor

        // Proceder con la eliminación
        const sqlDelete = "DELETE FROM proveedores WHERE id_proveedor = ?"

        pool.query(sqlDelete, [id], (error, result) => {
        if (error) {
            console.error("❌ Error al eliminar proveedor:", error)

            // Manejo de errores de integridad referencial
            if (error.code === "ER_ROW_IS_REFERENCED_2") {
            return res.status(409).json({
                error: "ERROR: No se puede eliminar el proveedor porque tiene registros relacionados",
            })
            }

            return res.status(500).json({ error: "ERROR: No se pudo eliminar el proveedor" })
        }

        console.log(`✅ Proveedor eliminado: ${nombreProveedor} (ID: ${id})`)

        res.json({
            mensaje: "Proveedor eliminado exitosamente",
            proveedor_eliminado: {
            id_proveedor: Number.parseInt(id),
            nombre_proveedor: nombreProveedor,
            },
        })
        })
    })
    }

    //// METODOS ADICIONALES ////

    /**
     * Obtiene solo proveedores activos
     * Endpoint: GET /api/proveedores/activos
     */
    const getActiveSuppliers = (req, res) => {
    const sql = "SELECT * FROM proveedores WHERE activo = 1 ORDER BY nombre_proveedor ASC"

    pool.query(sql, (error, rows) => {
        if (error) {
        console.error("❌ Error al obtener proveedores activos:", error)
        return res.status(500).json({ error: "ERROR: Intente mas tarde por favor" })
        }

        console.log(`✅ Proveedores activos obtenidos: ${rows.length} registros`)
        res.json(rows)
    })
    }

    //// FUNCIONES AUXILIARES ////

    /**
     * Valida formato de email
     * @param {string} email - Email a validar
     * @returns {boolean} - True si es válido
     */
    function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
    }

    /**
     * Valida formato de teléfono
     * @param {string} phone - Teléfono a validar
     * @returns {boolean} - True si es válido
     */
    function isValidPhone(phone) {
    // Permite números, guiones, espacios y paréntesis
    const phoneRegex = /^[-\d\s()+]+$/
    return phoneRegex.test(phone) && phone.length >= 8
    }

    // EXPORTAR TODAS LAS FUNCIONES DEL MODULO
    module.exports = {
        allSuppliers,
        showSupplier,
        storeSupplier,
        updateSupplier,
        destroySupplier,
        getActiveSuppliers,
}
