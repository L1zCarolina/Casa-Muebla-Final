/**
 * ====== MÓDULO DE PRODUCTOS - PANEL DE ADMINISTRACIÓN ======
 * Autor: Casa Muebla Carpintería
 * Descripción: Gestión completa de productos con prevención de duplicados
 * Funciones: CRUD, validaciones, vista previa, filtros, exportación
 * Fecha: 2024
 */

document.addEventListener("DOMContentLoaded", () => {
  // ====== VARIABLES GLOBALES ======
  const API_URL = (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1" ? "http://localhost:3001/api" : "/api") // URL base de la API
  let vistaActual = localStorage.getItem("vistaProductos") || "cards" // Vista por defecto: cards
  let editandoProducto = false // Flag para modo edición
  let productoEditandoId = null // ID del producto en edición
  let productosData = [] // Cache de productos cargados
  let enviandoFormulario = false // ← FLAG CRÍTICO: Prevenir envíos duplicados

  // ====== REFERENCIAS DOM ======
  // Elementos principales del DOM para manipulación
  const mensajeProductos = document.getElementById("mensaje-productos") // Área de mensajes
  const btnToggleVista = document.getElementById("btn-toggle-vista") // Botón cambiar vista
  const btnNuevoProducto = document.getElementById("btn-nuevo-producto") // Botón nuevo producto
  const formularioContainer = document.getElementById("formulario-producto-container") // Contenedor formulario
  const formularioProducto = document.getElementById("formulario-producto") // Formulario principal
  const formularioTitulo = document.getElementById("formulario-titulo") // Título del formulario
  const btnGuardarProducto = document.getElementById("btn-guardar-producto") // Botón guardar
  const btnCancelarProducto = document.getElementById("btn-cancelar-producto") // Botón cancelar
  const productosCards = document.getElementById("productos-cards") // Contenedor vista cards
  const productosTablaContainer = document.getElementById("productos-tabla-container") // Contenedor vista tabla

  // ====== VERIFICACIÓN DE AUTENTICACIÓN ======
  // Verificar que el usuario esté autenticado y sea administrador
  const token = localStorage.getItem("token")
  const usuario = JSON.parse(localStorage.getItem("usuario") || "{}")

  // Redirigir si no está autenticado o no es admin
  if (!token || usuario.rol !== "admin") {
    window.location.href = "mi-cuenta.html"
    return
  }

  // ====== FUNCIONES DE UTILIDAD ======

  /**
   * Función para obtener headers de autenticación
   * @returns {Object} Headers con token de autorización
   */
  function getAuthHeaders() {
    return {
      Authorization: `Bearer ${token}`,
    }
  }

  /**
   * Mostrar mensaje de estado al usuario
   * @param {string} mensaje - Texto del mensaje
   * @param {string} tipo - Tipo de mensaje (info, exito, error)
   */
  function mostrarMensaje(mensaje, tipo = "info") {
    if (!mensajeProductos) return

    // Aplicar clase CSS según tipo de mensaje
    mensajeProductos.className = `mensaje-estado mensaje-${tipo}`
    mensajeProductos.textContent = mensaje
    mensajeProductos.style.display = "block"

    // Auto-ocultar mensaje después de 5 segundos
    setTimeout(() => {
      mensajeProductos.style.display = "none"
    }, 5000)
  }

  /**
   * Limpiar mensajes mostrados
   */
  function limpiarMensajes() {
    if (mensajeProductos) {
      mensajeProductos.style.display = "none"
    }
  }

  // ====== GESTIÓN DE VISTA (CARDS VS TABLA) ======

  /**
   * Aplicar vista guardada en localStorage
   * Alterna entre vista de cards y tabla
   */
  function aplicarVistaGuardada() {
    if (vistaActual === "cards") {
      // Mostrar vista de cards
      productosCards.style.display = "grid"
      productosTablaContainer.style.display = "none"
      btnToggleVista.innerHTML = '<i class="fas fa-table"></i> Vista Tabla'
    } else {
      // Mostrar vista de tabla
      productosCards.style.display = "none"
      productosTablaContainer.style.display = "block"
      btnToggleVista.innerHTML = '<i class="fas fa-th-large"></i> Vista Cards'
    }
  }

  /**
   * Alternar entre vista de cards y tabla
   * Guarda preferencia en localStorage
   */
  function toggleVista() {
    vistaActual = vistaActual === "cards" ? "tabla" : "cards"
    localStorage.setItem("vistaProductos", vistaActual)
    aplicarVistaGuardada()
  }

  // ====== GESTIÓN DE FORMULARIO ======

  /**
   * Mostrar formulario de producto
   * Limpia mensajes y hace scroll al formulario
   */
  function mostrarFormularioProducto() {
    limpiarMensajes()
    formularioContainer.style.display = "block"
    formularioContainer.scrollIntoView({ behavior: "smooth" })
  }

  /**
   * Ocultar formulario de producto
   * Resetea todos los campos y estados
   */
  function ocultarFormularioProducto() {
    formularioContainer.style.display = "none"
    resetearFormularioProducto()
  }

  /**
   * Resetear formulario a estado inicial
   * Limpia campos, flags y configuraciones
   */
  function resetearFormularioProducto() {
    formularioProducto.reset() // Limpiar todos los campos
    editandoProducto = false // Salir de modo edición
    productoEditandoId = null // Limpiar ID de edición
    enviandoFormulario = false // ← CRÍTICO: Resetear flag de envío
    formularioTitulo.textContent = "Nuevo Producto" // Título por defecto
    btnGuardarProducto.innerHTML = '<i class="fas fa-save"></i> Guardar Producto' // Texto botón
    btnGuardarProducto.disabled = false // Habilitar botón

    // Limpiar campo oculto de ID
    const productoIdInput = document.getElementById("producto-id")
    if (productoIdInput) productoIdInput.value = ""

    // Ocultar contenedor de imagen actual
    const imagenActualContainer = document.getElementById("imagen-actual-container")
    if (imagenActualContainer) imagenActualContainer.style.display = "none"

    // Limpiar vista previa de nueva imagen
    const imagenPreview = document.getElementById("imagen-preview")
    if (imagenPreview) imagenPreview.innerHTML = ""

    // Configurar campo de imagen según modo
    const imagenInput = document.getElementById("imagen_producto")
    if (imagenInput) {
      if (!editandoProducto) {
        // En modo creación: imagen requerida
        imagenInput.setAttribute("required", "")
      } else {
        // En modo edición: imagen opcional
        imagenInput.removeAttribute("required")
      }
    }
  }

  // ====== CARGA DE PRODUCTOS ======

  /**
   * Cargar productos desde la API
   * Maneja respuestas estandarizadas y compatibilidad con formato anterior
   */
  async function cargarProductos() {
    try {
      console.log("🔄 Cargando productos...")

      // Realizar petición a la API
      const response = await fetch(`${API_URL}/productos`)
      const data = await response.json()

      // Verificar respuesta exitosa
      if (!response.ok) {
        throw new Error(data.mensaje || "Error al cargar productos")
      }

      // ✅ MANEJAR RESPUESTA ESTANDARIZADA
      // Soportar tanto formato nuevo como anterior
      let productos = []
      if (data.success && Array.isArray(data.data)) {
        // Formato nuevo: { success: true, data: [...] }
        productos = data.data
      } else if (Array.isArray(data)) {
        // Formato anterior: [...]
        productos = data
      } else {
        throw new Error("Formato de respuesta inválido")
      }

      // Guardar productos en cache
      productosData = productos
      console.log(`✅ ${productos.length} productos cargados`)

      // Renderizar productos en ambas vistas
      cargarProductosCards(productos)
      cargarProductosTabla(productos)

      // Actualizar contador en dashboard
      const contador = document.querySelector(".dashboard-card:nth-child(2) .count")
      if (contador) contador.textContent = productos.length

      // Mostrar mensaje apropiado
      if (productos.length === 0) {
        mostrarMensaje("No hay productos registrados", "info")
      } else {
        mostrarMensaje(`${productos.length} productos cargados correctamente`, "exito")
      }
    } catch (error) {
      console.error("❌ Error cargando productos:", error)
      mostrarMensaje(`Error al cargar productos: ${error.message}`, "error")
      // Limpiar datos en caso de error
      productosData = []
      cargarProductosCards([])
      cargarProductosTabla([])
    }
  }

  /**
   * Renderizar productos en vista de cards
   * @param {Array} productos - Array de productos a mostrar
   */
  function cargarProductosCards(productos) {
    if (!productosCards) return

    productosCards.innerHTML = ""

    // Mostrar mensaje si no hay productos
    if (productos.length === 0) {
      productosCards.innerHTML = `
        <div class="no-productos">
          <i class="fas fa-box-open fa-5x"></i>
          <h3>No hay productos registrados</h3>
          <p>Comienza agregando tu primer producto</p>
        </div>
      `
      return
    }

    // Generar card para cada producto
    productos.forEach((producto) => {
      const card = document.createElement("div")
      card.className = "producto-card"
      card.innerHTML = generarProductoCard(producto)
      productosCards.appendChild(card)
    })
  }

  /**
   * Renderizar productos en vista de tabla
   * @param {Array} productos - Array de productos a mostrar
   */
  function cargarProductosTabla(productos) {
    const tabla = document.getElementById("lista-productos")
    if (!tabla) return

    const tbody = tabla.querySelector("tbody")
    tbody.innerHTML = ""

    // Mostrar mensaje si no hay productos
    if (productos.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="9" style="text-align: center; padding: 40px;">
            <i class="fas fa-box-open fa-3x" style="opacity: 0.5; margin-bottom: 15px;"></i>
            <p style="opacity: 0.7;">No hay productos registrados</p>
          </td>
        </tr>
      `
      return
    }

    // Generar fila para cada producto
    productos.forEach((producto) => {
      const tr = document.createElement("tr")
      tr.innerHTML = generarProductoFila(producto)
      tbody.appendChild(tr)
    })
  }

  // ====== TEMPLATES DE RENDERIZADO ======

  /**
   * Generar HTML para card de producto
   * @param {Object} producto - Objeto producto
   * @returns {string} HTML de la card
   */
  function generarProductoCard(producto) {
    const imagenSrc = producto.imagen_producto || "/images/no-image.png"
    const categoria = obtenerNombreCategoria(producto.id_categoria)
    const stockClass = producto.stock > 10 ? "con-stock" : producto.stock > 0 ? "poco-stock" : "sin-stock"

    return `
      <div class="producto-imagen">
        <img src="${imagenSrc}" alt="${producto.nombre_producto}" onclick="mostrarImagenGrande('${imagenSrc}')">
      </div>
      <div class="producto-info">
        <h3 class="producto-nombre">${producto.nombre_producto}</h3>
        <p class="producto-descripcion">${producto.descripcion_producto}</p>
        <p class="producto-categoria">Categoría: ${categoria}</p>
        <div class="producto-detalles">
          <span class="producto-precio">$${Number.parseFloat(producto.precio).toFixed(2)}</span>
          <span class="producto-stock ${stockClass}">Stock: ${producto.stock}</span>
        </div>
      </div>
      <div class="producto-acciones">
        <button class="btn-editar" onclick="editarProducto(${producto.id_producto})">
          <i class="fas fa-edit"></i> Editar
        </button>
        <button class="btn-eliminar" onclick="eliminarProducto(${producto.id_producto})">
          <i class="fas fa-trash"></i> Eliminar
        </button>
      </div>
    `
  }

  /**
   * Generar HTML para fila de tabla
   * @param {Object} producto - Objeto producto
   * @returns {string} HTML de la fila
   */
  function generarProductoFila(producto) {
    const imagenSrc = producto.imagen_producto || "/images/no-image.png"
    const categoria = obtenerNombreCategoria(producto.id_categoria)

    return `
      <td><input type="checkbox" class="producto-checkbox" value="${producto.id_producto}"></td>
      <td>${producto.id_producto}</td>
      <td>
        <img src="${imagenSrc}" alt="${producto.nombre_producto}" 
             style="max-width: 50px; cursor: pointer;" 
             onclick="mostrarImagenGrande('${imagenSrc}')">
      </td>
      <td>${producto.nombre_producto}</td>
      <td>${producto.descripcion_producto}</td>
      <td>$${Number.parseFloat(producto.precio).toFixed(2)}</td>
      <td>${producto.stock}</td>
      <td>${categoria}</td>
      <td>
        <button class="btn-editar" onclick="editarProducto(${producto.id_producto})">
          <i class="fas fa-edit"></i>
        </button>
        <button class="btn-eliminar" onclick="eliminarProducto(${producto.id_producto})">
          <i class="fas fa-trash"></i>
        </button>
      </td>
    `
  }

  /**
   * Obtener nombre de categoría por ID
   * @param {number} idCategoria - ID de la categoría
   * @returns {string} Nombre de la categoría
   */
  function obtenerNombreCategoria(idCategoria) {
    const categorias = {
      1: "Sillas",
      2: "Mesas",
      3: "Muebles de sala",
      4: "Muebles de comedor",
      5: "Muebles de dormitorio",
      6: "Muebles de oficina",
    }
    return categorias[idCategoria] || "Sin categoría"
  }

  // ====== OPERACIONES CRUD ======

  /**
   * Guardar producto (crear o actualizar)
   * Función principal que maneja tanto creación como edición
   * @param {Event} e - Evento del formulario
   */
  async function guardarProducto(e) {
    e.preventDefault()

    // ✅ PREVENCIÓN CRÍTICA DE ENVÍOS DUPLICADOS
    // Verificar si ya se está enviando el formulario
    if (enviandoFormulario) {
      console.warn("⚠️ Intento de envío duplicado ignorado")
      return // Salir inmediatamente si ya se está enviando
    }

    // Marcar como enviando para prevenir duplicados
    enviandoFormulario = true
    const submitBtn = btnGuardarProducto
    const textoOriginal = submitBtn.innerHTML

    try {
      // ✅ CONFIGURAR ESTADO VISUAL DEL BOTÓN
      // Deshabilitar botón y mostrar loading
      submitBtn.disabled = true
      submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Guardando...'

      // ✅ PREPARAR DATOS DEL FORMULARIO
      // FormData maneja automáticamente archivos y campos de texto
      const formData = new FormData(formularioProducto)

      // ✅ DETERMINAR OPERACIÓN (CREAR VS ACTUALIZAR)
      let url, method
      if (editandoProducto && productoEditandoId) {
        // Modo edición: actualizar producto existente
        url = `${API_URL}/productos/${productoEditandoId}`
        method = "PUT"
        console.log("🔄 Actualizando producto ID:", productoEditandoId)
      } else {
        // Modo creación: crear nuevo producto
        url = `${API_URL}/productos`
        method = "POST"
        console.log("➕ Creando nuevo producto")
      }

      // ✅ REALIZAR PETICIÓN HTTP
      const response = await fetch(url, {
        method,
        body: formData, // FormData se envía automáticamente con Content-Type correcto
        headers: getAuthHeaders(), // Headers de autenticación
      })

      // Parsear respuesta JSON
      const data = await response.json()

      // Verificar si la respuesta fue exitosa
      if (!response.ok) {
        throw new Error(data.mensaje || "Error al guardar producto")
      }

      // ✅ VERIFICAR RESPUESTA ESTANDARIZADA
      if (data.success) {
        // Mostrar mensaje de éxito
        const mensaje = editandoProducto ? "Producto actualizado exitosamente" : "Producto creado exitosamente"
        mostrarMensaje(`✅ ${mensaje}`, "exito")

        // Ocultar formulario
        ocultarFormularioProducto()

        // Recargar productos después de un breve delay
        setTimeout(() => {
          cargarProductos()
        }, 500)
      } else {
        throw new Error(data.mensaje || "Error desconocido")
      }
    } catch (error) {
      console.error("❌ Error al guardar producto:", error)
      mostrarMensaje(`❌ Error: ${error.message}`, "error")
    } finally {
      // ✅ RESTAURAR ESTADO DEL BOTÓN
      // Siempre ejecutar, sin importar si hubo éxito o error
      enviandoFormulario = false // ← CRÍTICO: Permitir nuevos envíos
      submitBtn.disabled = false
      submitBtn.innerHTML = textoOriginal
    }
  }

  // ====== FUNCIONES GLOBALES (ACCESIBLES DESDE HTML) ======

  /**
   * Editar producto existente
   * Cargar datos del producto en el formulario para edición
   * @param {number} id - ID del producto a editar
   */
  window.editarProducto = async (id) => {
    try {
      console.log("✏️ Editando producto ID:", id)

      // Cargar datos del producto desde la API
      const response = await fetch(`${API_URL}/productos/${id}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.mensaje || "Error al cargar producto")
      }

      // ✅ MANEJAR RESPUESTA ESTANDARIZADA
      const producto = data.success ? data.data : data

      // ✅ CONFIGURAR MODO EDICIÓN
      editandoProducto = true
      productoEditandoId = id

      // ✅ LLENAR FORMULARIO CON DATOS EXISTENTES
      document.getElementById("producto-id").value = producto.id_producto
      document.getElementById("nombre_producto").value = producto.nombre_producto
      document.getElementById("descripcion").value = producto.descripcion_producto
      document.getElementById("precio").value = producto.precio
      document.getElementById("stock").value = producto.stock
      document.getElementById("categoria").value = producto.id_categoria

      // ✅ MOSTRAR IMAGEN ACTUAL SI EXISTE
      if (producto.imagen_producto) {
        const imagenActualContainer = document.getElementById("imagen-actual-container")
        const imagenActualPreview = document.getElementById("imagen-actual-preview")

        imagenActualContainer.style.display = "block"
        imagenActualPreview.innerHTML = `
          <img src="${producto.imagen_producto}" alt="Imagen actual" 
               style="max-width: 150px; border-radius: 5px; border: 2px solid #ddd;" 
               onclick="mostrarImagenGrande('${producto.imagen_producto}')">
        `
      }

      // ✅ CONFIGURAR FORMULARIO PARA EDICIÓN
      // Hacer imagen opcional en edición
      const imagenInput = document.getElementById("imagen_producto")
      imagenInput.removeAttribute("required")

      // Cambiar textos del formulario
      formularioTitulo.textContent = "Editar Producto"
      btnGuardarProducto.innerHTML = '<i class="fas fa-save"></i> Actualizar Producto'

      // Mostrar formulario y mensaje informativo
      mostrarFormularioProducto()
      mostrarMensaje("Editando producto. Modifica los campos necesarios.", "info")
    } catch (error) {
      console.error("❌ Error al cargar producto:", error)
      mostrarMensaje(`Error al cargar producto: ${error.message}`, "error")
    }
  }

  /**
   * Eliminar producto
   * Confirmar y eliminar producto de la base de datos
   * @param {number} id - ID del producto a eliminar
   */
  window.eliminarProducto = async (id) => {
    // Confirmar eliminación con el usuario
    if (!confirm("¿Estás seguro de eliminar este producto? Esta acción no se puede deshacer.")) {
      return
    }

    try {
      // Realizar petición DELETE
      const response = await fetch(`${API_URL}/productos/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.mensaje || "Error al eliminar producto")
      }

      // Verificar éxito en respuesta estandarizada
      if (data.success) {
        mostrarMensaje("✅ Producto eliminado exitosamente", "exito")
        cargarProductos() // Recargar lista
      } else {
        throw new Error(data.mensaje || "Error al eliminar")
      }
    } catch (error) {
      console.error("❌ Error al eliminar producto:", error)
      mostrarMensaje(`❌ Error: ${error.message}`, "error")
    }
  }

  /**
   * Mostrar imagen en modal grande
   * @param {string} src - URL de la imagen
   */
  window.mostrarImagenGrande = (src) => {
    // Crear modal overlay
    const modal = document.createElement("div")
    modal.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0,0,0,0.8); display: flex; justify-content: center; align-items: center;
      z-index: 9999; cursor: pointer;
    `

    // Crear imagen ampliada
    const img = document.createElement("img")
    img.src = src
    img.style.cssText = "max-width: 90%; max-height: 90%; border-radius: 10px;"

    // Agregar imagen al modal y evento de cierre
    modal.appendChild(img)
    modal.onclick = () => document.body.removeChild(modal)
    document.body.appendChild(modal)
  }

  /**
   * Mostrar formulario para nuevo producto
   */
  window.mostrarFormularioNuevoProducto = () => {
    resetearFormularioProducto()
    mostrarFormularioProducto()
  }

  // ====== VISTA PREVIA DE IMAGEN ======

  /**
   * Configurar vista previa de imagen seleccionada
   * Mostrar imagen antes de subir al servidor
   */
  function configurarVistaPrevia() {
    const imagenInput = document.getElementById("imagen_producto")
    const imagenPreview = document.getElementById("imagen-preview")

    if (imagenInput && imagenPreview) {
      imagenInput.addEventListener("change", function () {
        imagenPreview.innerHTML = ""

        const file = this.files[0]
        if (file) {
          // ✅ VALIDAR TAMAÑO DE ARCHIVO
          if (file.size > 5 * 1024 * 1024) {
            alert("La imagen supera los 5MB. Por favor, elige una más liviana.")
            this.value = ""
            return
          }

          // ✅ CREAR VISTA PREVIA
          const img = document.createElement("img")
          img.src = URL.createObjectURL(file)
          img.style.cssText = "max-width: 150px; border-radius: 5px; border: 2px solid #ddd;"

          // Liberar memoria cuando la imagen se carga
          img.onload = () => URL.revokeObjectURL(img.src)
          imagenPreview.appendChild(img)
        }
      })
    }
  }

  // ====== INICIALIZACIÓN DEL MÓDULO ======

  /**
   * Inicializar todas las funcionalidades del módulo
   * Configurar eventos, cargar datos iniciales
   */
  function inicializarProductos() {
    // ✅ CONFIGURAR EVENTOS DE BOTONES
    if (btnToggleVista) {
      btnToggleVista.addEventListener("click", toggleVista)
    }

    if (btnNuevoProducto) {
      btnNuevoProducto.addEventListener("click", mostrarFormularioNuevoProducto)
    }

    if (btnCancelarProducto) {
      btnCancelarProducto.addEventListener("click", ocultarFormularioProducto)
    }

    // ✅ CONFIGURAR EVENTO DE FORMULARIO
    if (formularioProducto) {
      formularioProducto.addEventListener("submit", guardarProducto)
    }

    // ✅ CONFIGURAR FUNCIONALIDADES ADICIONALES
    configurarVistaPrevia() // Vista previa de imágenes
    aplicarVistaGuardada() // Aplicar vista guardada
    cargarProductos() // Cargar productos iniciales
  }

  // ✅ INICIALIZAR MÓDULO
  // Ejecutar inicialización cuando el DOM esté listo
  inicializarProductos()
})
