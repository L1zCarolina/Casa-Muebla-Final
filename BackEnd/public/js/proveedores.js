/**
 * Script para manejar proveedores en el frontend
 * TODOS LOS CAMPOS SON OBLIGATORIOS
 */

/// CONFIGURACION INICIAL ///
document.addEventListener("DOMContentLoaded", () => {
  const API_URL = (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1" ? "http://localhost:3001/api" : "/api")

  //// FUNCIONES PRINCIPALES ////

  /**
   * Maneja el envío del formulario de proveedores
   * Valida que TODOS los campos estén completos
   */
  function agregarProveedor(event) {
    event.preventDefault()

    // 🚨 OBTENER Y VALIDAR TODOS LOS CAMPOS OBLIGATORIOS
    const camposObligatorios = {
      nombre_proveedor: document.getElementById("nombre_proveedor").value.trim(),
      contacto_nombre: document.getElementById("contacto_nombre").value.trim(),
      contacto_telefono: document.getElementById("contacto_telefono").value.trim(),
      contacto_email: document.getElementById("contacto_email").value.trim(),
      direccion: document.getElementById("direccion").value.trim(),tipo_material: document.getElementById("tipo_material").value.trim(),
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

    // Validación específica de email
    if (!isValidEmail(camposObligatorios.contacto_email)) {
      mostrarMensaje("❌ El formato del email no es válido", "error")
      document.getElementById("contacto_email").focus()
      return
    }

    // Validación específica de teléfono
    if (!isValidPhone(camposObligatorios.contacto_telefono)) {
      mostrarMensaje("❌ El formato del teléfono no es válido (mínimo 8 caracteres)", "error")
      document.getElementById("contacto_telefono").focus()
      return
    }

    // Preparar datos para envío
    const formData = {
      ...camposObligatorios,
      activo: 1,
    }

    console.log("📤 Enviando datos del proveedor:", formData)

    // Enviar al servidor
    fetch(`${API_URL}/proveedores`, {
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
          mostrarMensaje(`✅ ${data.mensaje}`, "exito")
          document.getElementById("form-proveedor").reset()
          cargarProveedores() // Recargar lista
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
      nombre_proveedor: "Nombre del Proveedor",
      contacto_nombre: "Nombre de Contacto",
      contacto_telefono: "Teléfono",
      contacto_email: "Email",
      direccion: "Dirección",
      tipo_material: "Tipo de Material",
      notas: "Notas Adicionales",
    }
    return nombres[campo] || campo
  }

  /**
   * Muestra mensajes de estado al usuario
   * @param {string} mensaje - Texto del mensaje
   * @param {string} tipo - Tipo: 'exito', 'error', 'info', 'advertencia'
   */
  function mostrarMensaje(mensaje, tipo) {
    const mensajeElement = document.getElementById("mensaje-proveedor")
    if (!mensajeElement) {
      console.warn("⚠️ Elemento 'mensaje-proveedor' no encontrado")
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
   * Carga y muestra la lista de proveedores
   */
  function cargarProveedores() {
    console.log("📥 Cargando lista de proveedores...")

    fetch(`${API_URL}/proveedores`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`)
        }
        return response.json()
      })
      .then((proveedores) => {
        console.log(`📋 Proveedores cargados: ${proveedores.length} registros`)
        mostrarProveedores(proveedores)
      })
      .catch((error) => {
        console.error("❌ Error al cargar proveedores:", error)
        mostrarMensaje("❌ Error al cargar la lista de proveedores", "error")
      })
  }

  /**
   * Renderiza la tabla de proveedores
   * @param {Array} proveedores - Array de objetos proveedor
   */
  function mostrarProveedores(proveedores) {
    const container = document.getElementById("lista-proveedores")
    if (!container) {
      console.warn("⚠️ Contenedor 'lista-proveedores' no encontrado")
      return
    }

    if (proveedores.length === 0) {
      container.innerHTML = `
        <div class="no-datos">
          <i class="fas fa-inbox"></i>
          <p>No hay proveedores registrados</p>
        </div>
      `
      return
    }

    // Crear tabla HTML estructurada
    let html = `
      <div class="tabla-container">
        <table class="tabla-proveedores">
          <thead>
            <tr>
              <th>ID</th>
              <th>Proveedor</th>
              <th>Contacto</th>
              <th>Teléfono</th>
              <th>Email</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
    `

    // Generar filas de la tabla
    proveedores.forEach((proveedor) => {
      const estadoClass = proveedor.activo ? "activo" : "inactivo"
      const estadoTexto = proveedor.activo ? "Activo" : "Inactivo"

      html += `
        <tr data-id="${proveedor.id_proveedor}" class="${estadoClass}">
          <td>${proveedor.id_proveedor}</td>
          <td>
            <strong>${proveedor.nombre_proveedor}</strong>
            <br><small class="direccion">${proveedor.direccion}</small>
          </td>
          <td>${proveedor.contacto_nombre}</td>
          <td>${proveedor.contacto_telefono}</td>
          <td>${proveedor.contacto_email}</td>
          <td>
            <span class="estado-badge ${estadoClass}">${estadoTexto}</span>
          </td>
          <td class="acciones">
            <button onclick="editarProveedor(${proveedor.id_proveedor})" 
                    class="btn-editar" title="Editar proveedor">
              <i class="fas fa-edit"></i>
            </button>
            <button onclick="eliminarProveedor(${proveedor.id_proveedor}, '${proveedor.nombre_proveedor}')" 
                    class="btn-eliminar" title="Eliminar proveedor">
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
        <p>Total de proveedores: <strong>${proveedores.length}</strong></p>
        <p>Activos: <strong>${proveedores.filter((p) => p.activo).length}</strong></p>
      </div>
    `

    container.innerHTML = html
  }

  //// FUNCIONES DE UTILIDAD ////

  /**
   * Valida formato de email
   * @param {string} email - Email a validar
   * @returns {boolean} - True si es válido
   */
  function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  /**
   * Valida formato de teléfono
   * @param {string} phone - Teléfono a validar
   * @returns {boolean} - True si es válido
   */
  function isValidPhone(phone) {
    const phoneRegex = /^[\d\s\-$$$$]+$/
    return phoneRegex.test(phone) && phone.length >= 8
  }

  //// EVENT LISTENERS ////

  // Configurar formulario de proveedores
  const formProveedor = document.getElementById("form-proveedor")
  if (formProveedor) {
    formProveedor.addEventListener("submit", agregarProveedor)
    console.log("✅ Formulario de proveedores configurado")
  }

  // Cargar proveedores al inicializar
  cargarProveedores()

  //// FUNCIONES GLOBALES PARA ACCIONES ////

  /**
   * Función global para editar proveedor
   * @param {number} id - ID del proveedor
   */
  window.editarProveedor = (id) => {
    console.log(`✏️ Editando proveedor ID: ${id}`)
    alert("🚧 Función de edición en desarrollo")
  }

  /**
   * Función global para eliminar proveedor
   * @param {number} id - ID del proveedor
   * @param {string} nombre - Nombre del proveedor
   */
  window.eliminarProveedor = (id, nombre) => {
    if (confirm(`⚠️ ¿Está seguro de eliminar el proveedor "${nombre}"?\n\nEsta acción no se puede deshacer.`)) {
      console.log(`🗑️ Eliminando proveedor ID: ${id}`)

      fetch(`${API_URL}/proveedores/${id}`, {
        method: "DELETE",
      })
        .then((response) => response.json())
        .then((data) => {
          if (data.error) {
            mostrarMensaje(`❌ ${data.error}`, "error")
          } else {
            mostrarMensaje(`✅ ${data.mensaje}`, "exito")
            cargarProveedores()
          }
        })
        .catch((error) => {
          console.error("❌ Error al eliminar:", error)
          mostrarMensaje("❌ Error al eliminar proveedor", "error")
        })
    }
  }
})
