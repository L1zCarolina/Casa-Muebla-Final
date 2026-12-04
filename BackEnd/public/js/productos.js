/**
 * Script para manejar productos en el frontend
 * TODOS LOS CAMPOS SON OBLIGATORIOS
 */

/// CONFIGURACION INICIAL ///
document.addEventListener("DOMContentLoaded", () => {
  const API_URL = (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1" ? "http://localhost:3001/api" : "/api")

  // Mapeo de categorías basado en el volcado SQL
  const categoriasMap = {
    1: 'Sillas',
    2: 'Mesas',
    3: 'Muebles de sala',
    4: 'Muebles de comedor',
    5: 'Muebles de dormitorio',
    6: 'Muebles de oficina'
  }

  //// FUNCIONES PRINCIPALES ////

  /**
   * Maneja el envío del formulario de productos
   * Valida que TODOS los campos estén completos
   */
  function agregarProducto(event) {
    event.preventDefault()

    // 🚨 OBTENER Y VALIDAR TODOS LOS CAMPOS OBLIGATORIOS
    const camposObligatorios = {
      nombre_producto: document.getElementById("nombre_producto").value.trim(),
      id_categoria: document.getElementById("id_categoria").value.trim(),
      precio: document.getElementById("precio").value.trim(),
      stock: document.getElementById("stock").value.trim(),
      descripcion_producto: document.getElementById("descripcion_producto").value.trim(),
    }

    // Validar que TODOS los campos estén completos
    for (const [campo, valor] of Object.entries(camposObligatorios)) {
      if (!valor) {
        const nombreCampo = obtenerNombreAmigable(campo)
        mostrarMensaje(`❌ El campo '${nombreCampo}' es obligatorio`, "error")
        document.getElementById(campo).focus()
        return
      }
    }

    // Al manejar imágenes (archivos binarios), usamos FormData en lugar de un objeto JSON común
    const formData = new FormData()
    formData.append("nombre_producto", camposObligatorios.nombre_producto)
    formData.append("id_categoria", camposObligatorios.id_categoria)
    formData.append("precio", camposObligatorios.precio)
    formData.append("stock", camposObligatorios.stock)
    formData.append("descripcion_producto", camposObligatorios.descripcion_producto)

    // Si el usuario seleccionó un archivo de imagen, lo adjuntamos
    const imagenInput = document.getElementById("imagen_producto")
    if (imagenInput && imagenInput.files[0]) {
      formData.append("imagen_producto", imagenInput.files[0])
    }

    console.log("📤 Enviando datos del producto (FormData)...")

    // Enviar al servidor
    fetch(`${API_URL}/productos`, {
      method: "POST",
      // NOTA: Cuando se usa FormData NO hay que definir el "Content-Type", el navegador lo hace solo.
      body: formData,
    })
      .then((response) => {
        console.log("📥 Respuesta del servidor:", response.status)
        return response.json()
      })
      .then((data) => {
        console.log("📋 Datos recibidos:", data)

        if (data.error) {
          mostrarMensaje(`❌ ${data.error}`, "error")
        } else {
          mostrarMensaje(`✅ ${data.mensaje}`, "exito")
          document.getElementById("form-producto").reset()
          cargarProductos() // Recargar lista
        }
      })
      .catch((error) => {
        console.error("❌ Error de conexión:", error)
        mostrarMensaje("❌ Error de conexión con el servidor", "error")
      })
  }

  /**
   * Obtiene el nombre amigable de un campo
   * @param {string} campo - Nombre del campo
   * @returns {string} - Nombre amigable
   */
  function obtenerNombreAmigable(campo) {
    const nombres = {
      nombre_producto: "Nombre del Producto",
      id_categoria: "Categoría",
      precio: "Precio",
      stock: "Stock Inicial",
      descripcion_producto: "Descripción",
      imagen_producto: "Imagen del Producto"
    }
    return nombres[campo] || campo
  }

  /**
   * Muestra mensajes de estado al usuario
   * @param {string} mensaje - Texto del mensaje
   * @param {string} tipo - Tipo: 'exito', 'error'
   */
  function mostrarMensaje(mensaje, tipo) {
    const mensajeElement = document.getElementById("mensaje-producto")
    if (!mensajeElement) {
      console.warn("⚠️ Elemento 'mensaje-producto' no encontrado")
      return
    }

    mensajeElement.textContent = mensaje
    mensajeElement.className = `mensaje-estado mensaje-${tipo}`
    mensajeElement.style.display = "block"

    // Auto-ocultar después de 5 segundos
    setTimeout(() => {
      mensajeElement.style.display = "none"
    }, 5000)
  }

  /**
   * Carga y muestra la lista de productos
   */
  function cargarProductos() {
    console.log("📥 Cargando lista de productos...")

    fetch(`${API_URL}/productos`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`)
        }
        return response.json()
      })
      .then((productos) => {
        console.log(`📋 Productos cargados: ${productos.length} registros`)
        mostrarProductos(productos)
      })
      .catch((error) => {
        console.error("❌ Error al cargar productos:", error)
        mostrarMensaje("❌ Error al cargar la lista de productos", "error")
      })
  }

  /**
   * Renderiza la tabla de productos
   * @param {Array} productos - Array de objetos producto
   */
  function mostrarProductos(productos) {
    const container = document.getElementById("lista-productos")
    if (!container) {
      console.warn("⚠️ Contenedor 'lista-productos' no encontrado")
      return
    }

    if (productos.length === 0) {
      container.innerHTML = `
        <div class="no-datos">
          <i class="fas fa-inbox"></i>
          <p>No hay productos registrados</p>
        </div>
      `
      return
    }

    // Crear tabla HTML estructurada idéntica a la de proveedores
    let html = `
      <div class="tabla-container">
        <table class="tabla-productos">
          <thead>
            <tr>
              <th>ID</th>
              <th>Imagen</th>
              <th>Producto</th>
              <th>Categoría</th>
              <th>Precio</th>
              <th>Stock</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
    `

    // Generar filas de la tabla
    productos.forEach((producto) => {
      // Si tiene una imagen asignada en el backend se usa, si no, una por defecto
      const imgUrl = producto.imagen_producto
      ? (producto.imagen_producto.startsWith("http") ? producto.imagen_producto : `/uploads/${producto.imagen_producto}`)
      : "./images/logo sin fondo.png";

      const estadoClass = producto.activo ? "activo" : "inactivo"

      html += `
        <tr data-id="${producto.id_producto}" class="${estadoClass}">
          <td>${producto.id_producto}</td>
          <td>
            <img src="${imgUrl}" alt="${producto.nombre_producto}" class="img-tabla-miniatura" style="width: 50px; height: 50px; object-fit: cover; border-radius: 4px;">
          </td>
          <td>
            <strong>${producto.nombre_producto}</strong>
            <br><small class="descripcion-corta">${producto.descripcion_producto.substring(0, 50)}...</small>
          </td>
          <td>${categoriasMap[producto.id_categoria] || 'Sin categoría'}</td>
          <td>$${Number(producto.precio).toFixed(2)}</td>
          <td>${producto.stock} u.</td>
          <td class="acciones">
            <button onclick="editarProducto(${producto.id_producto})" 
                    class="btn-editar" title="Editar producto">
              <i class="fas fa-edit"></i>
            </button>
            <button onclick="eliminarProducto(${producto.id_producto}, '${producto.nombre_producto}')" 
                    class="btn-eliminar" title="Eliminar producto">
              <i class="fas fa-trash"></i>
            </button>
          </td>
        </tr>
      `
    })

    html += `
          </tbody>
        </table>
      </div>
      <div class="tabla-info">
        <p>Total de productos: <strong>${productos.length}</strong></p>
      </div>
    `

    container.innerHTML = html
  }

  //// EVENT LISTENERS ////

  // Configurar formulario de productos
  const formProducto = document.getElementById("form-producto")
  if (formProducto) {
    formProducto.onsubmit = agregarProducto; 
    console.log("✅ Formulario de productos configurado")
  }

  // Cargar productos al inicializar
  cargarProductos()

  //// FUNCIONES GLOBALES PARA ACCIONES ////

  /**
   * Función global para editar producto
   * @param {number} id - ID del producto
   */
  window.editarProducto = (id) => {
    console.log(`✏️ Editando producto ID: ${id}`)
    alert("🚧 Función de edición en desarrollo")
  }

  /**
   * Función global para eliminar producto
   * @param {number} id - ID del producto
   * @param {string} nombre - Nombre del producto
   */
  window.eliminarProducto = (id, nombre) => {
    if (confirm(`⚠️ ¿Está seguro de eliminar el producto "${nombre}"?\n\nEsta acción no se puede deshacer.`)) {
      console.log(`🗑️ Eliminando producto ID: ${id}`)

      fetch(`${API_URL}/productos/${id}`, {
        method: "DELETE",
      })
        .then((response) => response.json())
        .then((data) => {
          if (data.error) {
            mostrarMensaje(`❌ ${data.error}`, "error")
          } else {
            mostrarMensaje(`✅ ${data.mensaje || "Producto Eliminado"}`, "exito")
            cargarProductos()
          }
        })
        .catch((error) => {
          console.error("❌ Error al eliminar:", error)
          mostrarMensaje("❌ Error al eliminar producto", "error")
        })
    }
  }
})