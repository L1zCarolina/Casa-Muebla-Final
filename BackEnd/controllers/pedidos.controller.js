/// CONTROLADORES DEL MODULO ///

const db = require("../db/db");

//// METODO GET  /////

// Para todos los pedidos
const allOrders = (req, res) => {
    const sql = "SELECT p.*, COALESCE(c.nombre_cliente, u.nombre_usuario, 'Cliente') AS cliente_nombre FROM pedidos p LEFT JOIN clientes c ON p.id_cliente = c.id_cliente LEFT JOIN usuarios u ON c.id_usuario = u.id_usuario OR p.id_cliente = u.id_usuario ORDER BY p.id_pedido DESC";
    db.query(sql, (error, rows) => {
        if(error){
            return res.status(500).json({error : "ERROR: Intente mas tarde por favor"});
        }
        res.json(rows);
    }); 
};

// Para un pedido
const showOrder = (req, res) => {
    const {id} = req.params;
    const sql = "SELECT * FROM pedidos WHERE id_pedido = ?";
    db.query(sql,[id], (error, rows) => {
        if(error){
            return res.status(500).json({error : "ERROR: Intente mas tarde por favor"});
        }
        if(rows.length == 0){
            return res.status(404).send({error : "ERROR: No existe el pedido buscado"});
        };
        res.json(rows[0]); 
    }); 
};

//// METODO POST  ////
const storeOrder = (req, res) => {
    const { id_cliente, estado_pedido, total, metodo_pago, notas, direccion_envio, fecha_entrega } = req.body;

    const insertarPedido = (clienteIdFinal) => {
    const sql = "INSERT INTO pedidos (id_cliente, estado_pedido, total, metodo_pago, notas, direccion_envio, fecha_entrega) VALUES (?,?,?,?,?,?,?)";
    db.query(
        sql,
        [clienteIdFinal, estado_pedido || "pendiente", total || 0, metodo_pago || null, notas || null, direccion_envio || null, fecha_entrega || null],
        (error, result) => {
        if (error) {
            console.error("Error SQL al crear pedido:", error.message);
            return res.status(500).json({ error: "Error al crear pedido: " + error.message });
        }
        res.status(201).json({
            id_pedido: result.insertId,
            id_cliente: clienteIdFinal,
            estado_pedido: estado_pedido || "pendiente",
            total,
            metodo_pago,
            notas,
            direccion_envio,
            fecha_entrega,
        });
        }
    );
    };

    // Verificar si el ID ya existe en clientes; si no, buscarlo en usuarios y crear su registro en clientes
    db.query("SELECT id_cliente FROM clientes WHERE id_cliente = ? OR id_usuario = ?", [id_cliente, id_cliente], (err, rows) => {
    if (!err && rows.length > 0) {
        return insertarPedido(rows[0].id_cliente);
    }

    db.query("SELECT id_usuario, nombre_usuario FROM usuarios WHERE id_usuario = ?", [id_cliente], (uErr, uRows) => {
        if (uErr || uRows.length === 0) {
        return insertarPedido(null); // La columna id_cliente permite NULL en tu SQL
        }
        const nombre = uRows[0].nombre_usuario || "Cliente";
        db.query(
        "INSERT INTO clientes (id_usuario, nombre_cliente, apellido_cliente, direccion_cliente) VALUES (?, ?, ?, ?)",
        [uRows[0].id_usuario, nombre, "-", direccion_envio || null],
        (insErr, insRes) => {
            if (insErr) return insertarPedido(null);
            insertarPedido(insRes.insertId);
        }
        );
    });
    });
};

//// METODO PUT  ////
// Para actualizar un pedido
const updateOrder=(req,res)=>{const{id}=req.params;const{id_cliente,estado_pedido,total,metodo_pago,notas,direccion_envio,fecha_entrega}=req.body;const u=(cid)=>{db.query("UPDATE pedidos SET id_cliente=?,estado_pedido=?,total=?,metodo_pago=?,notas=?,direccion_envio=?,fecha_entrega=? WHERE id_pedido=?",[cid,estado_pedido||"pendiente",total||0,metodo_pago||null,notas||null,direccion_envio||null,fecha_entrega||null,id],(e,r)=>{if(e)return res.status(500).json({error:e.message});if(!r.affectedRows)return res.status(404).json({error:"No existe"});res.json({id_pedido:id,id_cliente:cid,estado_pedido,total,metodo_pago,notas,direccion_envio,fecha_entrega});});};if(!id_cliente)return u(null);db.query("SELECT id_cliente FROM clientes WHERE id_cliente=? OR id_usuario=?",[id_cliente,id_cliente],(e,r)=>{u(!e&&r.length?r[0].id_cliente:id_cliente);});};

//// METODO DELETE ////
const destroyOrder = (req, res) => {
    const {id} = req.params;
    const sql = "DELETE FROM pedidos WHERE id_pedido = ?";
    db.query(sql,[id], (error, result) => {
        if(error){
            return res.status(500).json({error : "ERROR: Intente mas tarde por favor"});
        }
        if(result.affectedRows === 0){
            return res.status(404).send({error : "ERROR: El pedido a borrar no existe"});
        };
        res.json({mensaje : "Pedido Eliminado"});
    }); 
};

// EXPORTAR DEL MODULO TODAS LAS FUNCIONES
module.exports = {
    allOrders,
    showOrder,
    storeOrder,
    updateOrder,
    destroyOrder
};
