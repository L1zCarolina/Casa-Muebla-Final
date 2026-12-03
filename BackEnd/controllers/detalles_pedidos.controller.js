/**
 * Controlador para gestionar los detalles de pedidos
 * Maneja las operaciones CRUD para los detalles de cada pedido
 */

/// CONTROLADORES DEL MODULO ///
const db = require("../db/db");

//// METODO GET  /////
/**
 * Obtiene todos los detalles de pedidos
 */
const allOrderDetails = (req, res) => {
    const sql = "SELECT * FROM detalles_pedido";
    db.query(sql, (error, rows) => {
        if(error){
            console.error("Error al obtener detalles de pedidos:", error);
            return res.status(500).json({error : "ERROR: Intente mas tarde por favor"});
        }
        res.json(rows);
    }); 
};

/**
 * Obtiene un detalle de pedido específico por ID
 */
const showOrderDetail = (req, res) => {
    const { id } = req.params
    const sql = "SELECT * FROM detalles_pedido WHERE id_detalle = ?";
    db.query(sql, [id], (error, rows) => {
        if (error) {
            console.error("Error al obtener detalle de pedido:", error);
            return res.status(500).json({ error: "ERROR: Intente mas tarde por favor" });
        };
        if (rows.length === 0) {
            return res.status(404).send({ error: "ERROR: No existe el detalle de pedido buscado" });
        };
        res.json(rows[0]);
    }); 
};

//// METODO POST  ////
/**
 * Crea un nuevo detalle de pedido
 */
const storeOrderDetail = (req, res) => {
    const { id_pedido, id_producto, cantidad, precio_unitario, notas_especiales } = req.body;

    // Validación básica
    if (!id_pedido || !id_producto || !cantidad || !precio_unitario) {
        return res.status(400).json({
            error: "Datos incompletos. Se requiere id_pedido, id_producto, cantidad y precio_unitario",
        });
    }

    // Calcular subtotal
    const subtotal = cantidad * precio_unitario; 

    const sql = "INSERT INTO detalles_pedido (id_pedido, id_producto, cantidad, precio_unitario, subtotal, notas_especiales) VALUES (?,?,?,?,?,?)";

    db.query(sql,[id_pedido, id_producto, cantidad, precio_unitario, subtotal, notas_especiales || null], (error, result) => {
        if(error){
            console.error("Error al crear detalle de pedido:", error)
            return res.status(500).json({error : "ERROR: No se pudo crear el detalle de pedido"});
        }
        const detallePedido = { id_detalle: result.insertId, id_pedido, id_producto, cantidad, precio_unitario, subtotal, notas_especiales: notas_especiales || null, }
        
        res.status(201).json({
            mensaje: "Detalle de pedido creado exitosamente",
            detalle: detallePedido,
        });
    });     
};

//// METODO PUT  ////
/**
 * Actualiza un detalle de pedido existente
 */
const updateOrderDetail = (req, res) => {
    const {id} = req.params;
    const { cantidad, precio_unitario, notas_especiales } = req.body;
    
    // Validación básica
    if (!cantidad || !precio_unitario) {
        return res.status(400).json({
            error: "Datos incompletos. Se requiere cantidad y precio_unitario",
        })
    }

    // Calcular subtotal
    const subtotal = cantidad * precio_unitario;

    const sql ="UPDATE detalles_pedido SET cantidad = ?, precio_unitario = ?, subtotal = ?, notas_especiales = ? WHERE id_detalle = ?";
    db.query(sql,[cantidad, precio_unitario, subtotal, notas_especiales || null, id], (error, result) => {
        if(error){
            console.error("Error al actualizar detalle de pedido:", error)
            return res.status(500).json({ error: "ERROR: No se pudo actualizar el detalle de pedido" });
        }
        if(result.affectedRows == 0){
            return res.status(404).send({error : "ERROR: El detalle de pedido a modificar no existe"});
        }
        res.json({
            mensaje: "Detalle de pedido actualizado exitosamente",
            detalle: {
                id_detalle: id,
                cantidad,
                precio_unitario,
                subtotal,
                notas_especiales: notas_especiales || null, 
            }
        });
    });     
};

//// METODO DELETE ////
/**
 * Elimina un detalle de pedido
 */
const destroyOrderDetail = (req, res) => {
    const { id } = req.params;
    const sql = "DELETE FROM detalles_pedido WHERE id_detalle = ?";
    db.query(sql, [id], (error, result) => {
        if(error){
            console.error("Error al eliminar detalle de pedido:", error)
            return res.status(500).json({ error: "ERROR: No se pudo eliminar el detalle de pedido" });
        }

        if(result.affectedRows === 0){
            return res.status(404).json({ error: "ERROR: El detalle de pedido a borrar no existe" });
        }
        res.json({ mensaje: "Detalle de pedido eliminado exitosamente" });
    }); 
};

// EXPORTAR TODAS LAS FUNCIONES DEL MODULO
module.exports = {
    allOrderDetails,
    showOrderDetail,
    storeOrderDetail,
    updateOrderDetail,
    destroyOrderDetail
};
