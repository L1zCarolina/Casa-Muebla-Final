/**
 * Script para manejar categorías en el frontend
 * TODOS LOS CAMPOS SON OBLIGATORIOS
 */

/// CONFIGURACION INICIAL ///
document.addEventListener("DOMContentLoaded", () => {
  const API_URL = (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1" ? "http://localhost:3001/api" : "/api")

  //// FUNCIONES PRINCIPALES ////

  /**
   * Maneja el envío del formulario de categorías
   * Valida que todos los campos estén completos
   */
  function agregarCategoria(event) {
    event.preventDefault()

    // 🚨 OBTENER Y VALIDAR TODOS LOS CAMPOS OBLIGATORIOS (Coincidiendo con el controlador)
    const camposObligatorios = {
      nombre_categoria: document.getElementById("nombre_categoria").value.trim(),
      descripcion_categoria: document.getElementById("descripcion_categoria").value.trim(),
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

    // Preparar datos para el envío JSON
    const formData = {
      ...camposObligatorios
    }

    console.log("📤 Enviando datos de la categoría:", formData)

    // Enviar al servidor
    fetch(`${API_URL}/categorias`, {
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
          mostrarMensaje("✅ Categoría agregada con éxito", "exito")
          document.getElementById("form-categoria").reset()
          cargarCategorias() // Recargar lista dinámica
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
      nombre_categoria: "Nombre de la Categoría",
      descripcion_categoria: "Descripción de la Categoría",
    }
    return nombres[campo] || campo
  }

  /**
   * Muestra mensajes de estado temporales en pantalla
   * @param {string} mensaje - Texto del mensaje
   * @param {string} tipo - Tipo: 'exito', 'error'
   */
  function mostrarMensaje(mensaje, tipo) {
    const mensajeElement = document.getElementById("mensaje-categoria")
    if (!mensajeElement) {
      console.warn("⚠️ Elemento 'mensaje-categoria' no encontrado")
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
   * Carga y obtiene la lista de categorías del backend
   */
  function cargarCategorias() {
    console.log("📥 Cargando lista de categorías...")

    fetch(`${API_URL}/categorias`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`)
        }
        return response.json()
      })
      .then((categorias) => {
        console.log(`📋 Categorías cargadas: ${categorias.length} registros`)
        mostrarCategorias(categorias)
      })
      .catch((error) => {
        console.error("❌ Error al cargar categorías:", error)
        mostrarMensaje("❌ Error al cargar la lista de categorías", "error")
      })
  }

  /**
   * Renderiza la tabla de categorías
   * @param {Array} categorias - Array de objetos categoría
   */
  function mostrarCategorias(categorias) {
    const container = document.getElementById("lista-categorias")
    if (!container) {
      console.warn("⚠️ Contenedor 'lista-categorias' no encontrado")
      return
    }

    if (categorias.length === 0) {
      container.innerHTML = `
        <div class="no-datos">
          <i class="fas fa-inbox"></i>
          <p>No hay categorías registradas</p>
        </div>
      `
      return
    }

    // Crear tabla estructurada con el mismo diseño unificado
    let html = `
      <div class="tabla-container">
        <table class="tabla-categorias">
          <thead>
            <tr>
              <th>ID</th>
              <th>Nombre de Categoría</th>
              <th>Descripción</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
    `

    // Generar filas
    categorias.forEach((categoria) => {
      html += `
        <tr data-id="${categoria.id_categoria}">
          <td><strong># ${categoria.id_categoria}</strong></td>
          <td><strong>${categoria.nombre_categoria}</strong></td>
          <td>${categoria.descripcion_categoria || 'Sin descripción'}</td>
          <td class="acciones">
            <button onclick="editarCategoria(${categoria.id_categoria})" 
                    class="btn-editar" title="Editar categoría">
              <i class="fas fa-edit"></i>
            </button>
            <button onclick="eliminarCategoria(${categoria.id_categoria}, '${categoria.nombre_categoria}')" 
                    class="btn-eliminar" title="Eliminar categoría">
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
        <p>Total de categorías: <strong>${categorias.length}</strong></p>
      </div>
    `

    container.innerHTML = html
  }

  //// EVENT LISTENERS ////

  // Configurar envío del formulario de categorías
  const formCategoria = document.getElementById("form-categoria")
  if (formCategoria) {
    formCategoria.addEventListener("submit", agregarCategoria)
    console.log("✅ Formulario de categorías configurado")
  }

  // Cargar categorías en el arranque
  cargarCategorias()

  //// FUNCIONES GLOBALES PARA ACCIONES (Mapeadas a los botones de la tabla) ////

  /**
   * Función global para editar una categoría
   * @param {number} id - ID de la categoría
   */
  window.editarCategoria = (id) => {
    console.log(`✏️ Editando categoría ID: ${id}`)
    alert("🚧 Función de edición en desarrollo")
  }

  /**
   * Función global para eliminar una categoría
   * @param {number} id - ID de la categoría a eliminar
   * @param {string} nombre - Nombre de la categoría
   */
  window.eliminarCategoria = (id, nombre) => {
    if (confirm(`⚠️ ¿Está seguro de eliminar la categoría "${nombre}"?\n\nEsta acción podría afectar a los productos asociados.`)) {
      console.log(`🗑️ Eliminando categoría ID: ${id}`)

      fetch(`${API_URL}/categorias/${id}`, {
        method: "DELETE",
      })
        .then((response) => response.json())
        .then((data) => {
          if (data.error) {
            mostrarMensaje(`❌ ${data.error}`, "error")
          } else {
            mostrarMensaje(`✅ ${data.mensaje || "Categoría Eliminada"}`, "exito")
            cargarCategorias()
          }
        })
        .catch((error) => {
          console.error("❌ Error al eliminar:", error)
          mostrarMensaje("❌ Error al eliminar la categoría", "error")
        })
    }
  }
})