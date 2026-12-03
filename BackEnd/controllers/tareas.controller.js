const { pool } = require('../db/db');

// Obtener todas las tareas
const getAllTareas = (req, res, next) => {
  const sql = "SELECT * FROM tareas_empleados ORDER BY fecha_entrega ASC"; 
  pool.query(sql, (error, tareas) => {
    if (error) return next(error); // Delega al middleware de errores centralizado
    res.status(200).json(tareas);
  });
};

// Obtener tareas de un empleado específico
const getTareasEmpleado = (req, res, next) => {
  const { id_empleado } = req.params;
  const sql = "SELECT * FROM tareas_empleados WHERE id_empleado = ? ORDER BY fecha_entrega ASC";
  pool.query(sql, [id_empleado], (error, tareas) => {
    if (error) return next(error);
    res.status(200).json(tareas);
  });
};

// Obtener las tareas del empleado autenticado
const getMisTareas = (req, res, next) => {
  const id_empleado = req.user.id_usuario;
  const sql = "SELECT * FROM tareas_empleados WHERE id_empleado = ? ORDER BY fecha_entrega ASC";
  pool.query(sql, [id_empleado], (error, tareas) => {
    if (error) return next(error);
    res.status(200).json(tareas);
  });
};

// Obtener una tarea específica
const getTarea = (req, res, next) => {
  const { id_tarea } = req.params;
  const sql = "SELECT * FROM tareas_empleados WHERE id_tarea = ?";
  pool.query(sql, [id_tarea], (error, tareas) => {
    if (error) return next(error);
    if (tareas.length === 0) {
      return res.status(404).json({ message: "Tarea no encontrada" });
    }
    res.status(200).json(tareas[0]);
  });
};

// Crear una nueva tarea
const createTarea = (req, res, next) => {
  const { id_empleado, id_pedido, descripcion, fecha_entrega, prioridad } = req.body;
  const sql = "INSERT INTO tareas_empleados (id_empleado, id_pedido, descripcion, fecha_entrega, prioridad) VALUES (?,?,?,?,?)";
  pool.query(sql, [id_empleado, id_pedido || null, descripcion, fecha_entrega, prioridad || "media"], (error, result) => {
    if (error) return next(error);
    
    const sql2 = "SELECT * FROM tareas_empleados WHERE id_tarea = ?";
    pool.query(sql2, [result.insertId], (error2, nueva) => {
      if (error2) return next(error2);
      res.status(201).json(nueva[0]);
    });
  });
};

// Actualizar estado de una tarea
const updateEstadoTarea = (req, res, next) => {
  const { id_tarea } = req.params;
  const { estado, porcentaje_avance, notas } = req.body;
  const sql = "UPDATE tareas_empleados SET estado = ?, porcentaje_avance = ?, notas = ? WHERE id_tarea = ?";
  pool.query(sql, [estado, porcentaje_avance || 0, notas || null, id_tarea], (error, result) => {
    if (error) return next(error);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "ERROR: Tarea no encontrada" });
    }
    
    const sql2 = "SELECT * FROM tareas_empleados WHERE id_tarea = ?";
    pool.query(sql2, [id_tarea], (error2, actualizada) => {
      if (error2) return next(error2);
      res.status(200).json(actualizada[0]);
    });
  });
};

// Eliminar una tarea
const deleteTarea = (req, res, next) => {
  const { id_tarea } = req.params;
  const sql = "DELETE FROM tareas_empleados WHERE id_tarea = ?";
  pool.query(sql, [id_tarea], (error, result) => {
    if (error) return next(error);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "ERROR: Tarea no encontrada" });
    }
    res.status(200).json({ message: "Tarea eliminada exitosamente" });
  });
};

module.exports = {
  getAllTareas,
  getTareasEmpleado,
  getMisTareas,
  getTarea,
  createTarea,
  updateEstadoTarea,
  deleteTarea
};