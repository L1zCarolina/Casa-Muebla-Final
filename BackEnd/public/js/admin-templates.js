// ====== PLANTILLAS HTML PARA EL PANEL DE ADMINISTRACIÓN ======
const getImgUrl = (img) => (img && img.startsWith("http") ? img : `/uploads/${img}`);


const AdminTemplates = {
  // ====== PRODUCTOS ======
  noProductos: () => `
    <div class="no-productos">
      <div style="text-align: center; padding: 40px; color: #666;">
        <i class="fas fa-box" style="font-size: 3rem; margin-bottom: 20px; color: #ddd;"></i>
        <h3>No hay productos registrados</h3>
        <p>Comienza agregando tu primer producto</p>
        <button onclick="mostrarFormularioNuevoProducto()" class="boton-panel" style="margin-top: 20px;">
          <i class="fas fa-plus"></i> Agregar Producto
        </button>
      </div>
    </div>
  `,

  productoCard: (producto) => `
    <div class="producto-imagen">
      ${
        producto.imagen_producto
          ? `<img src="Reemplazar por: ${getImgUrl(producto.imagen_producto)}" 
              alt="${producto.nombre_producto}" 
              onclick="mostrarImagenGrande('Reemplazar por: ${getImgUrl(producto.imagen_producto)}')"
              style="cursor: pointer;">`
          : `<div class="sin-imagen">
              <i class="fas fa-image"></i>
              <span>Sin imagen</span>
            </div>`
      }
    </div>
    <div class="producto-info">
      <h3 class="producto-nombre">${producto.nombre_producto}</h3>
      <p class="producto-descripcion">${producto.descripcion_producto}</p>
      <div class="producto-detalles">
        <span class="producto-precio">$${Number.parseFloat(producto.precio).toFixed(2)}</span>
        <span class="producto-stock ${producto.stock <= 0 ? "sin-stock" : producto.stock <= 10 ? "poco-stock" : "con-stock"}">
          Stock: ${producto.stock}
        </span>
      </div>
      <p class="producto-categoria">${AdminTemplates.obtenerNombreCategoria(producto.id_categoria)}</p>
    </div>
    <div class="producto-acciones">
      <button class="btn-editar" onclick="editarProducto(${producto.id_producto})" title="Editar producto">
        <i class="fas fa-edit"></i> Editar
      </button>
      <button class="btn-eliminar" onclick="eliminarProducto(${producto.id_producto})" title="Eliminar producto">
        <i class="fas fa-trash"></i> Eliminar
      </button>
    </div>
  `,

  noProductosTabla: () => `
    <tr>
      <td colspan="9" style="text-align: center; padding: 20px; color: #666;">
        <i class="fas fa-box-open fa-2x" style="opacity: 0.5; margin-bottom: 10px;"></i>
        <br>No hay productos registrados
      </td>
    </tr>
  `,

  productoFila: (producto) => `
    <td style="text-align: center;">
      <input type="checkbox" class="producto-checkbox" value="${producto.id_producto}" onchange="actualizarSeleccion()">
    </td>
    <td style="font-weight: bold;">${producto.id_producto}</td>
    <td style="text-align: center;">
      ${
        producto.imagen_producto
          ? `<img src="Reemplazar por: ${getImgUrl(producto.imagen_producto)}" 
              alt="Imagen" 
              style="width: 50px; height: 50px; object-fit: cover; border-radius: 5px; cursor: pointer;"
              onclick="mostrarImagenGrande('Reemplazar por: ${getImgUrl(producto.imagen_producto)}')">`
          : '<span style="color: #999; font-size: 12px;">Sin imagen</span>'
      }
    </td>
    <td style="font-weight: 500;">${producto.nombre_producto}</td>
    <td style="font-size: 13px; color: #666;" title="${producto.descripcion_producto}">
      ${
        producto.descripcion_producto?.length > 50
          ? producto.descripcion_producto.substring(0, 50) + "..."
          : producto.descripcion_producto || "Sin descripción"
      }
    </td>
    <td style="color: #e8491d; font-weight: bold;">$${Number.parseFloat(producto.precio).toFixed(2)}</td>
    <td style="text-align: center;">
      <span style="background: ${producto.stock > 10 ? "#d4edda" : producto.stock > 0 ? "#fff3cd" : "#f8d7da"}; 
                color: ${producto.stock > 10 ? "#155724" : producto.stock > 0 ? "#856404" : "#721c24"}; 
                padding: 2px 8px; border-radius: 12px; font-size: 12px;">
        ${producto.stock}
      </span>
    </td>
    <td>${AdminTemplates.obtenerNombreCategoria(producto.id_categoria)}</td>
    <td style="text-align: center;">
      <button class="btn-icon btn-editar" onclick="editarProducto(${producto.id_producto})" title="Editar producto">
        <i class="fas fa-edit"></i>
      </button>
      <button class="btn-icon btn-eliminar" onclick="eliminarProducto(${producto.id_producto})" title="Eliminar producto">
        <i class="fas fa-trash"></i>
      </button>
    </td>
  `,

  imagenActual: (imagen) => `
    <img src="Reemplazar por: ${getImgUrl(imagen)}" 
        alt="Imagen actual" 
        style="max-width: 150px; border-radius: 5px; cursor: pointer; border: 2px solid #ddd;"
        onclick="mostrarImagenGrande('Reemplazar por: ${getImgUrl(imagen)}')">
    <p style="font-size: 12px; color: #666; margin-top: 5px;">
      Deja el campo de imagen vacío para mantener la imagen actual
    </p>
  `,

  // ====== PROVEEDORES ======
  noProveedoresTabla: () => `
    <tr>
      <td colspan="7" style="text-align: center; padding: 20px; color: #666;">
        <i class="fas fa-truck fa-2x" style="opacity: 0.5; margin-bottom: 10px;"></i>
        <br>No hay proveedores registrados
      </td>
    </tr>
  `,

  proveedorFila: (proveedor) => `
    <td style="font-weight: bold;">${proveedor.id_proveedor}</td>
    <td style="font-weight: 500;">${proveedor.nombre_proveedor}</td>
    <td>${proveedor.contacto_nombre || proveedor.nombre_proveedor}</td>
    <td>${proveedor.contacto_email || proveedor.email}</td>
    <td>${proveedor.contacto_telefono || proveedor.telefono}</td>
    <td>
      <span style="background: #e3f2fd; color: #1976d2; padding: 2px 8px; border-radius: 12px; font-size: 12px;">
        ${proveedor.tipo_material || "No especificado"}
      </span>
    </td>
    <td style="text-align: center;">
      <button class="btn-icon btn-editar" onclick="editarProveedor(${proveedor.id_proveedor})" title="Editar proveedor">
        <i class="fas fa-edit"></i>
      </button>
      <button class="btn-icon btn-eliminar" onclick="eliminarProveedor(${proveedor.id_proveedor})" title="Eliminar proveedor">
        <i class="fas fa-trash"></i>
      </button>
    </td>
  `,

  // ====== USUARIOS ======
  noUsuariosTabla: () => `
    <tr>
      <td colspan="7" style="text-align: center; padding: 20px; color: #666;">
        <i class="fas fa-users fa-2x" style="opacity: 0.5; margin-bottom: 10px;"></i>
        <br>No hay usuarios registrados
      </td>
    </tr>
  `,

  usuarioFila: (usuario) => {
    const fechaRegistro = usuario.fecha_registro ? new Date(usuario.fecha_registro).toLocaleDateString() : "N/A"

    return `
      <td style="font-weight: bold;">${usuario.id_usuario}</td>
      <td style="text-align: center;">
        ${
          usuario.foto_perfil
            ? `<img src="Reemplazar por: ${getImgUrl(usuario.foto_perfil)}" 
                alt="Foto" 
                style="width: 40px; height: 40px; object-fit: cover; border-radius: 50%; cursor: pointer;"
                onclick="mostrarImagenGrande('Reemplazar por: ${getImgUrl(usuario.foto_perfil)}')">`
            : '<i class="fas fa-user-circle" style="font-size: 40px; color: #ddd;"></i>'
        }
      </td>
      <td style="font-weight: 500;">${usuario.nombre_usuario}</td>
      <td>${usuario.email_usuario}</td>
      <td>
        <span style="background: ${usuario.rol === "admin" ? "#dc3545" : "#28a745"}; 
                    color: white; padding: 2px 8px; border-radius: 12px; font-size: 12px;">
          ${usuario.rol === "admin" ? "Administrador" : "Empleado"}
        </span>
      </td>
      <td style="font-size: 13px; color: #666;">${fechaRegistro}</td>
      <td style="text-align: center;">
        <button class="btn-icon btn-editar" onclick="editarUsuario(${usuario.id_usuario})" title="Editar usuario">
          <i class="fas fa-edit"></i>
        </button>
        ${
          usuario.rol !== "admin"
            ? `
        <button class="btn-icon btn-eliminar" onclick="eliminarUsuario(${usuario.id_usuario})" title="Eliminar usuario">
          <i class="fas fa-trash"></i>
        </button>
        `
            : '<span style="color: #999; font-size: 12px;">Protegido</span>'
        }
      </td>
    `
  },


  // ====== PEDIDOS ======
  noPedidosTabla: () => `
    <tr>
      <td colspan="8" style="text-align: center; padding: 20px; color: #666;">
        <i class="fas fa-shopping-cart fa-2x" style="opacity: 0.5; margin-bottom: 10px;"></i>
        <br>No hay pedidos registrados
      </td>
    </tr>
  `,

  pedidoFila: (pedido) => {
    const fechaPedido = pedido.fecha_pedido ? new Date(pedido.fecha_pedido).toLocaleDateString() : "N/A"
    const fechaEntrega = pedido.fecha_entrega ? new Date(pedido.fecha_entrega).toLocaleDateString() : "N/A"

    // Determinar color del estado
    let estadoColor = "#6c757d" // gris por defecto
    switch (pedido.estado_pedido?.toLowerCase()) {
      case "pendiente":
        estadoColor = "#ffc107" // amarillo
        break
      case "en proceso":
        estadoColor = "#17a2b8" // azul
        break
      case "completado":
        estadoColor = "#28a745" // verde
        break
      case "cancelado":
        estadoColor = "#dc3545" // rojo
        break
    }

    return `
      <td style="font-weight: bold;">${pedido.id_pedido}</td>
      <td style="font-weight: 500;">${pedido.nombre_cliente || "Cliente Ocasional"}</td> <!-- Muestra el nombre -->
      <td>
        <span style="background: ${estadoColor}; color: white; padding: 2px 8px; border-radius: 12px; font-size: 12px;">
          ${pedido.estado_pedido || "Sin estado"}
        </span>
      </td>
      <td style="color: #e8491d; font-weight: bold;">$${Number.parseFloat(pedido.total || 0).toFixed(2)}</td>
      <td style="font-size: 13px;">${pedido.metodo_pago || "N/A"}</td>
      <td style="font-size: 13px; color: #666;">${fechaPedido}</td>
      <td style="font-size: 13px; color: #666;">${fechaEntrega}</td>
      <td style="text-align: center;">
        <button class="btn-icon btn-editar" onclick="editarPedido(${pedido.id_pedido})" title="Editar pedido">
          <i class="fas fa-edit"></i>
        </button>
        <button class="btn-icon btn-eliminar" onclick="eliminarPedido(${pedido.id_pedido})" title="Eliminar pedido">
          <i class="fas fa-trash"></i>
        </button>
      </td>
    `
  },

  // ====== UTILIDADES ======
  obtenerNombreCategoria: (idCategoria) => {
    const categorias = {
      1: "Sillas",
      2: "Mesas",
      3: "Muebles de sala",
      4: "Muebles de comedor",
      5: "Muebles de dormitorio",
      6: "Muebles de oficina",
    }
    return categorias[idCategoria] || "Sin categoría"
  },

  modalImagenEstilos: () => `
    position: fixed; top: 0; left: 0; width: 100%; height: 100%;
    background: rgba(0,0,0,0.8); display: flex; justify-content: center; align-items: center;
    z-index: 9999; cursor: pointer;
  `,

  // ====== BOTONES DE ACCIÓN ======
  botonesAccion: {
    editar: (id, tipo) => `s
      <button class="btn-icon btn-editar" onclick="editar${tipo}(${id})" title="Editar ${tipo.toLowerCase()}">
        <i class="fas fa-edit"></i>
      </button>
    `,

    eliminar: (id, tipo) => `
      <button class="btn-icon btn-eliminar" onclick="eliminar${tipo}(${id})" title="Eliminar ${tipo.toLowerCase()}">
        <i class="fas fa-trash"></i>
      </button>
    `,

    ver: (id, tipo) => `
      <button class="btn-icon btn-ver" onclick="ver${tipo}(${id})" title="Ver ${tipo.toLowerCase()}">
        <i class="fas fa-eye"></i>
      </button>
    `,
  },

  // ====== ESTADOS Y BADGES ======
  badge: (texto, tipo = "info") => {
    const colores = {
      success: { bg: "#d4edda", color: "#155724" },
      warning: { bg: "#fff3cd", color: "#856404" },
      danger: { bg: "#f8d7da", color: "#721c24" },
      info: { bg: "#e3f2fd", color: "#1976d2" },
      primary: { bg: "#cce5ff", color: "#004085" },
    }

    const color = colores[tipo] || colores.info

    return `
      <span style="background: ${color.bg}; color: ${color.color}; 
            padding: 2px 8px; border-radius: 12px; font-size: 12px;">
        ${texto}
      </span>
    `
  },

  // ====== ICONOS COMUNES ======
  icono: (nombre, tamaño = "1x", color = "#666") => `
    <i class="fas fa-${nombre} fa-${tamaño}" style="color: ${color};"></i>
  `,

  // ====== MENSAJES DE ESTADO ======
  mensajeVacio: (icono, titulo, descripcion = "", boton = null) => `
    <div style="text-align: center; padding: 40px; color: #666;">
      <i class="fas fa-${icono}" style="font-size: 3rem; margin-bottom: 20px; color: #ddd;"></i>
      <h3>${titulo}</h3>
      ${descripcion ? `<p>${descripcion}</p>` : ""}
      ${boton ? `<div style="margin-top: 20px;">${boton}</div>` : ""}
    </div>
  `,
}

// ====== FUNCIONES AUXILIARES GLOBALES ======
window.AdminTemplates = AdminTemplates
