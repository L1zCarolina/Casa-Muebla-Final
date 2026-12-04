DROP DATABASE IF EXISTS casa_muebla_carpinteria;
CREATE DATABASE casa_muebla_carpinteria;
USE casa_muebla_carpinteria;

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+00:00";

-- 1. Tabla categorias
CREATE TABLE `categorias` (
  `id_categoria` int(11) NOT NULL AUTO_INCREMENT,
  `nombre_categoria` varchar(50) NOT NULL,
  `descripcion_categoria` text DEFAULT NULL,
  `imagen_categoria` varchar(255) DEFAULT NULL,
  `activo` tinyint(1) DEFAULT 1,
  PRIMARY KEY (`id_categoria`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO `categorias` (`id_categoria`, `nombre_categoria`, `descripcion_categoria`, `imagen_categoria`, `activo`) VALUES
(1, 'Sillas', 'Diferentes tipos de sillas', NULL, 1),
(2, 'Mesas', 'Mesas de comedor y de café', NULL, 1),
(3, 'Muebles de sala', 'Muebles para la sala de estar', NULL, 1),
(4, 'Muebles de comedor', 'Mesas, sillas y otros muebles para el comedor', NULL, 1),
(5, 'Muebles de dormitorio', 'Camas, armarios y otros muebles para el dormitorio', NULL, 1),
(6, 'Muebles de oficina', 'Escritorios, sillas y otros muebles para oficina', NULL, 1);

-- 2. Tabla usuarios
CREATE TABLE `usuarios` (
  `id_usuario` int(11) NOT NULL AUTO_INCREMENT,
  `nombre_usuario` varchar(100) NOT NULL,
  `email_usuario` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `rol` enum('admin','cliente','empleado') NOT NULL DEFAULT 'cliente',
  `foto_perfil` varchar(255) DEFAULT NULL,
  `fecha_registro` timestamp NOT NULL DEFAULT current_timestamp(),
  `ultimo_login` timestamp NULL DEFAULT NULL,
  `activo` tinyint(1) DEFAULT 1,
  PRIMARY KEY (`id_usuario`),
  UNIQUE KEY `email_usuario` (`email_usuario`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO `usuarios` (`id_usuario`, `nombre_usuario`, `email_usuario`, `password`, `rol`, `foto_perfil`, `fecha_registro`, `ultimo_login`, `activo`) VALUES
(1, 'Usuario Prueba Admin', 'admin@casamuebla.com', '$2a$08$3iKsE9r5xTk1Xfwd2Jx0kehpXUg5TyE2EVLZ19Gh601/gyh6/Rrqi', 'admin', NULL, '2025-05-21 03:10:19', NULL, 1),
(2, 'Usuario Prueba Empleado', 'empleado@casamuebla.com', '$2a$08$RdKcetI/MYG1opmgMOmL2eJX7.bxCXYu/c7GAhnEQtHLB53fFmZiC', 'empleado', NULL, '2025-05-21 03:11:11', NULL, 1),
(3, 'Usuario Prueba Cliente', 'cliente@casamuebla.com', '$2a$08$VRp0FHrxnkAy7OjA6Hc7m.yB/e6nuxDxNt7Wz/wq8ubc.O3c7xBbm', 'cliente', NULL, '2025-05-21 03:11:53', NULL, 1);

-- 3. Tabla clientes
CREATE TABLE `clientes` (
  `id_cliente` int(11) NOT NULL AUTO_INCREMENT,
  `id_usuario` int(11) DEFAULT NULL,
  `nombre_cliente` varchar(100) NOT NULL,
  `apellido_cliente` varchar(100) NOT NULL,
  `telefono_cliente` varchar(20) DEFAULT NULL,
  `direccion_cliente` text DEFAULT NULL,
  `ciudad` varchar(50) DEFAULT NULL,
  `estado` varchar(50) DEFAULT NULL,
  `codigo_postal` varchar(10) DEFAULT NULL,
  `fecha_registro` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id_cliente`),
  KEY `id_usuario` (`id_usuario`),
  CONSTRAINT `clientes_ibfk_1` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id_usuario`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO `clientes` (`id_cliente`, `id_usuario`, `nombre_cliente`, `apellido_cliente`, `telefono_cliente`, `direccion_cliente`, `ciudad`, `estado`, `codigo_postal`, `fecha_registro`) VALUES
(1, 3, 'Juan', 'Pérez', NULL, NULL, NULL, NULL, NULL, '2025-05-21 03:24:58'),
(2, NULL, 'Juan', 'Perez', '1123654325', 'rwedas134', NULL, NULL, NULL, '2025-05-21 03:49:11');

-- 4. Tabla productos
CREATE TABLE `productos` (
  `id_producto` int(11) NOT NULL AUTO_INCREMENT,
  `nombre_producto` varchar(100) NOT NULL,
  `descripcion_producto` text DEFAULT NULL,
  `precio` decimal(10,2) NOT NULL,
  `stock` int(11) DEFAULT 0,
  `id_categoria` int(11) DEFAULT NULL,
  `imagen_producto` varchar(255) DEFAULT NULL,
  `destacado` tinyint(1) DEFAULT 0,
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  `activo` tinyint(1) DEFAULT 1,
  PRIMARY KEY (`id_producto`),
  KEY `idx_productos_categoria` (`id_categoria`),
  CONSTRAINT `productos_ibfk_1` FOREIGN KEY (`id_categoria`) REFERENCES `categorias` (`id_categoria`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO `productos` (`id_producto`, `nombre_producto`, `descripcion_producto`, `precio`, `stock`, `id_categoria`, `imagen_producto`, `destacado`, `fecha_creacion`, `activo`) VALUES
(1, 'Silla Clásica', 'Silla de madera maciza', 45.00, 20, 1, NULL, 0, '2025-05-21 03:24:58', 1),
(2, 'Mesa Redonda', 'Mesa de comedor redonda', 120.00, 5, 2, NULL, 0, '2025-05-21 03:24:58', 1),
(3, 'Mesa Ratona', 'asdsdfgds', 50000.00, 3, 2, '1748135519560.png', 0, '2025-05-25 01:11:59', 1);

-- 5. Tabla comentarios_producto
CREATE TABLE `comentarios_producto` (
  `id_comentario` int(11) NOT NULL AUTO_INCREMENT,
  `id_producto` int(11) NOT NULL,
  `id_cliente` int(11) NOT NULL,
  `calificacion` int(11) NOT NULL CHECK (`calificacion` between 1 and 5),
  `comentario` text DEFAULT NULL,
  `fecha_comentario` timestamp NOT NULL DEFAULT current_timestamp(),
  `aprobado` tinyint(1) DEFAULT 0,
  PRIMARY KEY (`id_comentario`),
  KEY `id_producto` (`id_producto`),
  KEY `id_cliente` (`id_cliente`),
  CONSTRAINT `comentarios_producto_ibfk_1` FOREIGN KEY (`id_producto`) REFERENCES `productos` (`id_producto`) ON DELETE CASCADE,
  CONSTRAINT `comentarios_producto_ibfk_2` FOREIGN KEY (`id_cliente`) REFERENCES `clientes` (`id_cliente`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 6. Tabla proveedores (ya incluye tipo_material y campos actualizados)
CREATE TABLE `proveedores` (
  `id_proveedor` int(11) NOT NULL AUTO_INCREMENT,
  `nombre_proveedor` varchar(100) NOT NULL,
  `contacto_nombre` varchar(100) NOT NULL,
  `contacto_telefono` varchar(20) NOT NULL,
  `contacto_email` varchar(100) NOT NULL,
  `direccion` text NOT NULL,
  `tipo_material` enum('madera','metal','vidrio','textil','plastico','otro') NOT NULL DEFAULT 'otro',
  `notas` text DEFAULT NULL,
  `activo` tinyint(1) DEFAULT 1,
  PRIMARY KEY (`id_proveedor`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 7. Tabla compras_proveedor
CREATE TABLE `compras_proveedor` (
  `id_compra` int(11) NOT NULL AUTO_INCREMENT,
  `id_proveedor` int(11) NOT NULL,
  `fecha_compra` timestamp NOT NULL DEFAULT current_timestamp(),
  `total` decimal(10,2) NOT NULL,
  `estado_compra` enum('pendiente','recibida','cancelada') DEFAULT 'pendiente',
  `notas` text DEFAULT NULL,
  PRIMARY KEY (`id_compra`),
  KEY `id_proveedor` (`id_proveedor`),
  CONSTRAINT `compras_proveedor_ibfk_1` FOREIGN KEY (`id_proveedor`) REFERENCES `proveedores` (`id_proveedor`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 8. Tabla materiales
CREATE TABLE `materiales` (
  `id_material` int(11) NOT NULL AUTO_INCREMENT,
  `nombre_material` varchar(100) NOT NULL,
  `descripcion_material` text DEFAULT NULL,
  `unidad_medida` varchar(20) NOT NULL,
  `precio_unitario` decimal(10,2) NOT NULL,
  `stock` int(11) DEFAULT 0,
  `stock_minimo` int(11) DEFAULT 5,
  `proveedor` varchar(100) DEFAULT NULL,
  `fecha_actualizacion` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id_material`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 9. Tabla detalles_compra
CREATE TABLE `detalles_compra` (
  `id_detalle_compra` int(11) NOT NULL AUTO_INCREMENT,
  `id_compra` int(11) NOT NULL,
  `id_material` int(11) NOT NULL,
  `cantidad` decimal(10,2) NOT NULL,
  `precio_unitario` decimal(10,2) NOT NULL,
  `subtotal` decimal(10,2) NOT NULL,
  PRIMARY KEY (`id_detalle_compra`),
  KEY `id_compra` (`id_compra`),
  KEY `id_material` (`id_material`),
  CONSTRAINT `detalles_compra_ibfk_1` FOREIGN KEY (`id_compra`) REFERENCES `compras_proveedor` (`id_compra`) ON DELETE CASCADE,
  CONSTRAINT `detalles_compra_ibfk_2` FOREIGN KEY (`id_material`) REFERENCES `materiales` (`id_material`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 10. Tabla pedidos
CREATE TABLE `pedidos` (
  `id_pedido` int(11) NOT NULL AUTO_INCREMENT,
  `id_cliente` int(11) DEFAULT NULL,
  `fecha_pedido` timestamp NOT NULL DEFAULT current_timestamp(),
  `estado_pedido` enum('pendiente','en_proceso','completado','cancelado') DEFAULT 'pendiente',
  `total` decimal(10,2) NOT NULL,
  `metodo_pago` varchar(50) DEFAULT NULL,
  `notas` text DEFAULT NULL,
  `direccion_envio` text DEFAULT NULL,
  `fecha_entrega` date DEFAULT NULL,
  PRIMARY KEY (`id_pedido`),
  KEY `idx_pedidos_cliente` (`id_cliente`),
  CONSTRAINT `pedidos_ibfk_1` FOREIGN KEY (`id_cliente`) REFERENCES `clientes` (`id_cliente`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 11. Tabla detalles_pedido
CREATE TABLE `detalles_pedido` (
  `id_detalle` int(11) NOT NULL AUTO_INCREMENT,
  `id_pedido` int(11) NOT NULL,
  `id_producto` int(11) DEFAULT NULL,
  `cantidad` int(11) NOT NULL,
  `precio_unitario` decimal(10,2) NOT NULL,
  `subtotal` decimal(10,2) NOT NULL,
  `notas_especiales` text DEFAULT NULL,
  PRIMARY KEY (`id_detalle`),
  KEY `id_producto` (`id_producto`),
  KEY `idx_detalles_pedido` (`id_pedido`,`id_producto`),
  CONSTRAINT `detalles_pedido_ibfk_1` FOREIGN KEY (`id_pedido`) REFERENCES `pedidos` (`id_pedido`) ON DELETE CASCADE,
  CONSTRAINT `detalles_pedido_ibfk_2` FOREIGN KEY (`id_producto`) REFERENCES `productos` (`id_producto`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 12. Tabla imagenes_producto
CREATE TABLE `imagenes_producto` (
  `id_imagen` int(11) NOT NULL AUTO_INCREMENT,
  `id_producto` int(11) NOT NULL,
  `url_imagen` varchar(255) NOT NULL,
  `es_principal` tinyint(1) DEFAULT 0,
  PRIMARY KEY (`id_imagen`),
  KEY `id_producto` (`id_producto`),
CONSTRAINT imagenes_producto_ibfk_1 FOREIGN KEY (id_producto) REFERENCES productos (id_producto) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 13. Tabla materiales_producto
CREATE TABLE materiales_producto (
id_material_producto int(11) NOT NULL AUTO_INCREMENT,
id_producto int(11) NOT NULL,
id_material int(11) NOT NULL,
cantidad decimal(10,2) NOT NULL,
PRIMARY KEY (id_material_producto),
KEY id_material (id_material),
KEY idx_materiales_producto (id_producto,id_material),
CONSTRAINT materiales_producto_ibfk_1 FOREIGN KEY (id_producto) REFERENCES productos (id_producto) ON DELETE CASCADE,
CONSTRAINT materiales_producto_ibfk_2 FOREIGN KEY (id_material) REFERENCES materiales (id_material) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 14. Tabla pagos
CREATE TABLE pagos (
id_pago int(11) NOT NULL AUTO_INCREMENT,
id_pedido int(11) NOT NULL,
monto decimal(10,2) NOT NULL,
fecha_pago timestamp NOT NULL DEFAULT current_timestamp(),
metodo_pago varchar(50) NOT NULL,
estado_pago enum('pendiente','completado','rechazado') DEFAULT 'pendiente',
referencia varchar(100) DEFAULT NULL,
PRIMARY KEY (id_pago),
KEY id_pedido (id_pedido),
CONSTRAINT pagos_ibfk_1 FOREIGN KEY (id_pedido) REFERENCES pedidos (id_pedido) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 15. Tabla tareas_empleados
CREATE TABLE tareas_empleados (
id_tarea int(11) NOT NULL AUTO_INCREMENT,
id_empleado int(11) NOT NULL,
id_pedido int(11) DEFAULT NULL,
descripcion text NOT NULL,
fecha_asignacion timestamp NOT NULL DEFAULT current_timestamp(),
fecha_entrega date NOT NULL,
estado enum('pendiente','en_progreso','completada','retrasada') DEFAULT 'pendiente',
porcentaje_avance int(11) DEFAULT 0,
notas text DEFAULT NULL,
prioridad enum('baja','media','alta') DEFAULT 'media',
PRIMARY KEY (id_tarea),
KEY idx_tareas_empleado (id_empleado),
KEY idx_tareas_pedido (id_pedido),
CONSTRAINT tareas_empleados_ibfk_1 FOREIGN KEY (id_empleado) REFERENCES usuarios (id_usuario) ON DELETE CASCADE,
CONSTRAINT tareas_empleados_ibfk_2 FOREIGN KEY (id_pedido) REFERENCES pedidos (id_pedido) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 16. Tabla cotizaciones
CREATE TABLE cotizaciones (
id_cotizacion int(11) NOT NULL AUTO_INCREMENT,
cliente_id int(11) NOT NULL,
tipo_mueble varchar(100) NOT NULL,
descripcion text DEFAULT NULL,
fecha timestamp NOT NULL DEFAULT current_timestamp(),
PRIMARY KEY (id_cotizacion),
KEY idx_cliente (cliente_id),
CONSTRAINT cotizaciones_ibfk_1 FOREIGN KEY (cliente_id) REFERENCES clientes (id_cliente) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 17. Tabla configuracion
CREATE TABLE configuracion (
id_configuracion int(11) NOT NULL AUTO_INCREMENT,
nombre_sitio varchar(100) NOT NULL,
logo_url varchar(255) DEFAULT NULL,
email_contacto varchar(100) DEFAULT NULL,
telefono_contacto varchar(20) DEFAULT NULL,
direccion text DEFAULT NULL,
horario_atencion text DEFAULT NULL,
facebook_url varchar(255) DEFAULT NULL,
instagram_url varchar(255) DEFAULT NULL,
twitter_url varchar(255) DEFAULT NULL,
meta_descripcion text DEFAULT NULL,
meta_keywords text DEFAULT NULL,
terminos_condiciones text DEFAULT NULL,
politica_privacidad text DEFAULT NULL,
ultima_actualizacion timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
PRIMARY KEY (id_configuracion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 18. Tabla contactos
CREATE TABLE contactos (
id_contacto int(11) NOT NULL AUTO_INCREMENT,
nombre varchar(100) NOT NULL,
email varchar(100) NOT NULL,
telefono varchar(20) DEFAULT NULL,
asunto varchar(100) DEFAULT NULL,
mensaje text NOT NULL,
fecha_contacto timestamp NOT NULL DEFAULT current_timestamp(),
leido tinyint(1) DEFAULT 0,
respondido tinyint(1) DEFAULT 0,
PRIMARY KEY (id_contacto)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 19. Tabla newsletter
CREATE TABLE `newsletter` (
  `id_suscriptor` int(11) NOT NULL AUTO_INCREMENT,
  `email` varchar(100) NOT NULL,
  `fecha_suscripcion` timestamp NOT NULL DEFAULT current_timestamp(),
  `activo` tinyint(1) DEFAULT 1,
  PRIMARY KEY (`id_suscriptor`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;