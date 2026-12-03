const express = require('express');
const router = express.Router();
const {
  getAllTareas,
  getTareasEmpleado,
  getMisTareas,
  getTarea,
  createTarea,
  updateEstadoTarea,
  deleteTarea
} = require('../controllers/tareas.controller');

const authMiddleware = require('../middlewares/auth.middleware');
//  Importar un middleware de roles para proteger rutas de admin
// const { checkRole } = require('../middlewares/role.middleware'); 

// NOTA: Mantenemos 'mis-tareas' ARRIBA de '/:id_tarea' para evitar conflictos de Express.

//// 1. RUTAS ESTÁTICAS / ESPECÍFICAS (Siempre van arriba) ////

// Empleados: Obtener tareas del usuario logueado
router.get('/mis-tareas', authMiddleware, getMisTareas);

// Administradores: Obtener todas las tareas del sistema
// (Idealmente protegido con checkRole('admin'))
router.get('/', authMiddleware, getAllTareas); 
router.post('/', authMiddleware, createTarea);


//// 2. RUTAS DINÁMICAS / CON PARÁMETROS (Siempre van abajo) ////

// Administradores: Acciones por ID de empleado o tarea
router.get('/empleado/:id_empleado', authMiddleware, getTareasEmpleado);
router.delete('/:id_tarea', authMiddleware, deleteTarea);

// Empleados: Ver detalle y actualizar estado de una tarea específica
router.get('/:id_tarea', authMiddleware, getTarea);
router.put('/:id_tarea/estado', authMiddleware, updateEstadoTarea);


module.exports = router;