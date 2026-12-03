/**
 * Configuración de conexión a la base de datos MySQL
 * Este archivo establece y exporta la conexión a la base de datos
 */
const mysql = require("mysql2");
require("dotenv").config();

// Obtener configuración de la base de datos desde variables de entorno
const dbConfig = {
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "casa_muebla_carpinteria",
    port: Number(process.env.DB_PORT) || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    // Activa SSL automáticamente cuando DB_SSL=true (obligatorio para TiDB Cloud)
    ...(process.env.DB_SSL === "true" && {
        ssl: {
            minVersion: "TLSv1.2",
            rejectUnauthorized: true,
        },
    }),
};  

// Crear pool de conexiones para mejor rendimiento
const pool = mysql.createPool(dbConfig);

// Verificar conexión
pool.getConnection((err, connection) => {
    if (err) {
        console.error("❌ Error al conectar a la base de datos MySQL:", err);
    
        if (err.code === "PROTOCOL_CONNECTION_LOST") {
            console.error("La conexión a la base de datos fue cerrada");
        };
        if (err.code === "ER_CON_COUNT_ERROR") {
            console.error("La base de datos tiene demasiadas conexiones");
        };
        if (err.code === "ECONNREFUSED") {
            console.error("La conexión a la base de datos fue rechazada");
        };
        if (err.code === "ER_ACCESS_DENIED_ERROR") {
            console.error("Acceso denegado: usuario o contraseña incorrectos");
        };
    
        return;
    };

    if (connection) {
        console.log("✅ Conexión a la base de datos MySQL establecida correctamente");
        connection.release();
    };
});

// Exportar el pool de conexiones
module.exports = pool;
