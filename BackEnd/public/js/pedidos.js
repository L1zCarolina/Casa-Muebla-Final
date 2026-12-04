/**
 * Script para manejar pedidos en el frontend
 * TODOS LOS CAMPOS SON OBLIGATORIOS
 */

/// CONFIGURACION INICIAL ///
document.addEventListener("DOMContentLoaded", () => {
  const API_URL = (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1" ? "http://localhost:3001/api" : "/api")

  //// FUNCIONES PRINCIPALES ////

  /**
   * Maneja el envío del formulario de pedidos
   * Valida que TODOS los campos estén completos
   */
  function agregarPedido(event) {
    event.preventDefault()

    // 🚨 OBTENER Y VALIDAR TODOS LOS CAMPOS OBLIGATORIOS (Coincidiendo con el controlador backend)
    const camposObligatorios = {
      id_cliente: document.getElementById("id_cliente").value.trim(),
      estado_pedido: document.getElementById("estado_pedido").value.trim(),
      total: document.getElementById("total").value.trim(),
      metodo_pago: document.getElementById("metodo_pago").value.trim(),
      fecha_entrega: document.getElementById("fecha_entrega").value.trim(),
      direccion_envio: document.getElementById("direccion_envio").value.trim(),
      notas: document.getElementById("notas").value.trim(),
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

    // Preparar el objeto JSON exacto para enviar al backend
    const formData = {
      ...camposObligatorios,
      id_cliente: parseInt(camposObligatorios.id_cliente),
      total: parseFloat(camposObligatorios.total)
    }

    console.log("📤 Enviando datos del pedido:", formData)

    // Enviar al servidor
    fetch(`${API_URL}/pedidos`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(formData),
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
          mostrarMensaje("✅ Pedido creado exitosamente", "exito")
          document.getElementById("form-pedido").reset()
          cargarPedidos() // Recargar lista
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
      id_cliente: "ID del Cliente",
      estado_pedido: "Estado del Pedido",
      total: "Total del Pedido",
      metodo_pago: "Método de Pago",
      fecha_entrega: "Fecha de Entrega",
      direccion_envio: "Dirección de Envío",
      notas: "Notas u Observaciones"
    }
    return nombres[campo] || campo
  }

  /**
   * Muestra mensajes de estado al usuario
   * @param {string} mensaje - Texto del mensaje
   * @param {string} tipo - Tipo: 'exito', 'error'
   */
  function mostrarMensaje(mensaje, tipo) {
    const mensajeElement = document.getElementById("mensaje-pedido")
    if (!mensajeElement) {
      console.warn("⚠️ Elemento 'mensaje-pedido' no encontrado")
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
   * Carga y muestra la lista de pedidos
   */
  function cargarPedidos() {
    console.log("📥 Cargando lista de pedidos...")

    fetch(`${API_URL}/pedidos`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`)
        }
        return response.json()
      })
      .then((pedidos) => {
        console.log(`📋 Pedidos cargados: ${pedidos.length} registros`)
        mostrarPedidos(pedidos)
      })
      .catch((error) => {
        console.error("❌ Error al cargar pedidos:", error)
        mostrarMensaje("❌ Error al cargar la lista de pedidos", "error")
      })
  }

  /**
   * Renderiza la tabla de pedidos
   * @param {Array} pedidos - Array de objetos pedido
   */
  function mostrarPedidos(pedidos) {
    const container = document.getElementById("lista-pedidos")
    if (!container) {
      console.warn("⚠️ Contenedor 'lista-pedidos' no encontrado")
      return
    }

    if (pedidos.length === 0) {
      container.innerHTML = `
        <div class="no-datos">
          <i class="fas fa-inbox"></i>
          <p>No hay pedidos registrados</p>
        </div>
      `
      return
    }

    // Crear tabla HTML estructurada idéntica a la de proveedores y productos
    let html = `
      <div class="tabla-container">
        <table class="tabla-pedidos">
          <thead>
            <tr>
              <th>ID Pedido</th>
              <th>Cliente (ID)</th>
              <th>Total</th>
              <th>Método Pago</th>
              <th>Entrega</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
    `

    // Generar filas de la tabla
    pedidos.forEach((pedido) => {
      // Clases de estilo dinámicas según el estado configurado en tu ENUM de la base de datos
      const estadoClass = pedido.estado_pedido.toLowerCase()

      // Formatear fecha para que sea legible (YYYY-MM-DD)
      const fechaFormateada = pedido.fecha_entrega ? pedido.fecha_entrega.substring(0, 10) : 'No definida'

      html += `
        <tr data-id="${pedido.id_pedido}">
          <td><strong># ${pedido.id_pedido}</strong></td>
          <td>Cliente #${pedido.id_cliente}</td>
          <td>$${Number(pedido.total).toFixed(2)}</td>
          <td>${pedido.metodo_pago || 'No especificado'}</td>
          <td>${fechaFormateada}</td>
          <td>
            <span class="estado-badge badge-${estadoClass}">${pedido.estado_pedido}</span>
          </td>
          <td class="acciones">
            <button onclick="editarPedido(${pedido.id_pedido})" 
                    class="btn-editar" title="Editar pedido">
              <i class="fas fa-edit"></i>
            </button>
            <button onclick="eliminarPedido(${pedido.id_pedido})" 
                    class="btn-eliminar" title="Eliminar pedido">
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
        <p>Total de pedidos gestionados: <strong>${pedidos.length}</strong></p>
      </div>
    `

    container.innerHTML = html
  }

  //// EVENT LISTENERS ////

  // Configurar formulario de pedidos
  const formPedido = document.getElementById("form-pedido")
  if (formPedido) {
    formPedido.addEventListener("submit", agregarPedido)
    console.log("✅ Formulario de pedidos configurado")
  }

  // Cargar pedidos al inicializar
  cargarPedidos()

  //// FUNCIONES GLOBALES PARA ACCIONES ////

  /**
   * Función global para editar pedido
   * @param {number} id - ID del pedido
   */
  window.editarPedido = (id) => {
    console.log(`✏️ Editando pedido ID: ${id}`)
    alert("🚧 Función de edición en desarrollo")
  }

  /**
   * Función global para eliminar pedido
   * @param {number} id - ID del pedido
   */
  window.eliminarPedido = (id) => {
    if (confirm(`⚠️ ¿Está seguro de eliminar el pedido #${id}?\n\nEsta acción eliminará el registro del sistema.`)) {
      console.log(`🗑️ Eliminando pedido ID: ${id}`)

      fetch(`${API_URL}/pedidos/${id}`, {
        method: "DELETE",
      })
        .then((response) => response.json())
        .then((data) => {
          if (data.error) {
            mostrarMensaje(`❌ ${data.error}`, "error")
          } else {
            mostrarMensaje(`✅ ${data.mensaje || "Pedido Eliminado"}`, "exito")
            cargarPedidos()
          }
        })
        .catch((error) => {
          console.error("❌ Error al eliminar:", error)
          mostrarMensaje("❌ Error al eliminar el pedido", "error")
        })
    }
  }
})