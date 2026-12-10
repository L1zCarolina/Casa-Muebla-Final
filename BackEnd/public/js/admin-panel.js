// admin-panel.js - Panel de administración ARREGLADO COMPLETAMENTE

document.addEventListener("DOMContentLoaded", () => {
  // Variables globales
  const API_URL = (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1" ? "http://localhost:3001/api" : "/api")
  let vistaActual = localStorage.getItem("vistaProductos") || "cards"
  let editandoProducto = false;
  let productoEditandoId = null;
  let seccionActual = "dashboard"
  
  const productosSeleccionados = new Set()
  let productosData = [] // ← CACHE DE PRODUCTOS
  
  const getImgUrl = (img) => (img && img.startsWith("http") ? img : `/uploads/${img}`);


  // Referencias DOM
  const btnLogout = document.getElementById("btn-logout")
  const panelNavButtons = document.querySelectorAll(".panel-nav-btn")
  const panelSections = document.querySelectorAll(".panel-section")

  // Referencias específicas de productos
  const mensajeProductos = document.getElementById("mensaje-productos")
  const btnToggleVista = document.getElementById("btn-toggle-vista")
  const btnNuevoProducto = document.getElementById("btn-nuevo-producto")
  const formularioContainer = document.getElementById("formulario-producto-container")
  const formularioProducto = document.getElementById("formulario-producto")
  const formularioTitulo = document.getElementById("formulario-titulo")
  const btnGuardarProducto = document.getElementById("btn-guardar-producto")
  const btnCancelarProducto = document.getElementById("btn-cancelar-producto")
  const productosCards = document.getElementById("productos-cards")
  const productosTablaContainer = document.getElementById("productos-tabla-container")

  // Verificar autenticación
  const token = localStorage.getItem("token")
  const usuario = JSON.parse(localStorage.getItem("usuario") || "{}")

  if (!token || usuario.rol !== "admin") {
    window.location.href = "mi-cuenta.html"
    return
  }

  // Headers para peticiones
  function getAuthHeader() {
    return {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    }
  }

  // ========== RESTAURAR SECCIÓN ACTIVA AL RECARGAR ==========
  function restaurarSeccionActiva() {
    const seccionGuardada = localStorage.getItem("seccionActiva") || "dashboard"
    cambiarSeccion(seccionGuardada)
  }

  // ========== CAMBIAR SECCIÓN Y GUARDAR ESTADO ==========
  function cambiarSeccion(seccion) {
    seccionActual = seccion
    localStorage.setItem("seccionActiva", seccion)

    // Actualizar navegación
    panelNavButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.section === seccion)
    })

    // Mostrar sección
    panelSections.forEach((sec) => {
      sec.classList.toggle("active", sec.id === seccion)
    })

    // Si cambiamos de sección, ocultar formulario de producto
    if (seccion !== "productos") {
      ocultarFormularioProducto()
    }

    // ← RESTAURAR VISTA AL ENTRAR A PRODUCTOS
    if (seccion === "productos") {
      aplicarVistaGuardada()
    }
  }

  // ========== GESTIÓN DE VISTA Y RECORDAR PREFERENCIA ==========
  function aplicarVistaGuardada() {
    console.log("Aplicando vista guardada:", vistaActual)

    if (vistaActual === "cards") {
      productosCards.style.display = "grid"
      productosTablaContainer.style.display = "none"
      btnToggleVista.innerHTML = '<i class="fas fa-table"></i> Vista Tabla'

      // ← RECARGAR CARDS SI ESTÁN VACÍAS PERO HAY DATOS
      if (productosData.length > 0 && productosCards.children.length === 0) {
        cargarProductosCards(productosData)
      }
    } else {
      productosCards.style.display = "none"
      productosTablaContainer.style.display = "block"
      btnToggleVista.innerHTML = '<i class="fas fa-th-large"></i> Vista Cards'

      // ← RECARGAR TABLA SI ESTÁ VACÍA PERO HAY DATOS
      if (productosData.length > 0) {
        const tbody = document.querySelector("#lista-productos tbody")
        if (tbody && tbody.children.length === 0) {
          cargarProductosTabla(productosData)
        }
      }
    }
  }

  function toggleVista() {
    vistaActual = vistaActual === "cards" ? "tabla" : "cards"
    localStorage.setItem("vistaProductos", vistaActual)
    console.log("Cambiando vista a:", vistaActual)

    aplicarVistaGuardada()
  }

  // ========== FUNCIONES DE UTILIDAD ==========

  function mostrarMensaje(mensaje, tipo = "info") {
    if (!mensajeProductos) return

    mensajeProductos.className = `mensaje-estado mensaje-${tipo}`
    mensajeProductos.textContent = mensaje
    mensajeProductos.style.display = "block"

    // Auto-ocultar después de 5 segundos
    setTimeout(() => {
      mensajeProductos.style.display = "none"
    }, 5000)
  }

  function obtenerNombreCategoria(idCategoria,nombreCat){if(nombreCat)return nombreCat;const c={1:"Sillas",2:"Mesas",3:"Muebles de sala",4:"Muebles de comedor",5:"Muebles de dormitorio",6:"Muebles de oficina",7:"Muebles de cocina",8:"Muebles de baño",9:"Exterior / Jardín",10:"A medida / Otros"};return c[idCategoria]||"Sin categoría"}

  // ========== GESTIÓN DE PRODUCTOS ==========

  function mostrarFormularioProducto() {
    formularioContainer.style.display = "block"
    formularioContainer.scrollIntoView({ behavior: "smooth" })
  }

  function ocultarFormularioProducto() {
    formularioContainer.style.display = "none"
    resetearFormularioProducto()
  }

  function resetearFormularioProducto() {
    formularioProducto.reset()
    editandoProducto = false
    productoEditandoId = null
    formularioTitulo.textContent = "Nuevo Producto"
    btnGuardarProducto.innerHTML = '<i class="fas fa-save"></i> Guardar Producto'

    // Limpiar campo hidden
    const productoIdInput = document.getElementById("producto-id")
    if (productoIdInput) {
      productoIdInput.value = ""
    }

    // Ocultar imagen actual
    const imagenActualContainer = document.getElementById("imagen-actual-container")
    if (imagenActualContainer) {
      imagenActualContainer.style.display = "none"
    }

    // Limpiar vista previa
    const imagenPreview = document.getElementById("imagen-preview")
    if (imagenPreview) {
      imagenPreview.innerHTML = ""
    }

    // Hacer imagen requerida para nuevos productos
    const imagenInput = document.getElementById("imagen_producto")
    if (imagenInput) {
      if (!editandoProducto) {
        imagenInput.setAttribute("required", "")
      } else {
        imagenInput.removeAttribute("required")
      }
    }
  }

  function cargarProductos() {
    console.log("Cargando productos...")

    fetch(`${API_URL}/productos`)
      .then((response) => {
        console.log("Respuesta recibida:", response.status)
        if (!response.ok) throw new Error("Error al cargar productos")
        return response.json()
      })
      .then((data) => {
        console.log("Datos recibidos:", data)

        // ← VERIFICAR QUE SEA ARRAY Y NO OBJETO CON MENSAJE
        let productos = []
        if (Array.isArray(data)) {
          productos = data
        } else if (data && Array.isArray(data.productos)) {
          productos = data.productos
        } else {
          console.error("Respuesta no es array válido:", data)
          throw new Error("Formato de respuesta inválido")
        }

        // ← GUARDAR EN CACHE
        productosData = productos
        console.log(`Procesando ${productos.length} productos`)

        // Cargar en ambas vistas
        cargarProductosCards(productos)
        cargarProductosTabla(productos)

        // Actualizar contador en dashboard
        const contador = document.querySelector(".dashboard-card:nth-child(2) .count")
        if (contador) contador.textContent = productos.length

        if (productos.length === 0) {
          mostrarMensaje("No hay productos registrados", "info")
        } else {
          mostrarMensaje(`${productos.length} productos cargados correctamente`, "exito")
        }
      })
      .catch((error) => {
        console.error("Error cargando productos:", error)
        mostrarMensaje("Error al cargar productos", "error")
        productosData = []
        cargarProductosCards([])
        cargarProductosTabla([])
      })
  }

  function cargarProductosCards(productos) {
    if (!productosCards) return

    productosCards.innerHTML = ""

    if (productos.length === 0) {
      productosCards.innerHTML = `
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
      `
      return
    }

    productos.forEach((producto) => {
      const card = document.createElement("div")
      card.className = "producto-card"
      card.innerHTML = `
        <div class="producto-imagen">
          ${
            producto.imagen_producto
              ? `<img src="${getImgUrl(producto.imagen_producto)}" alt="${producto.nombre_producto}" onclick="mostrarImagenGrande('${getImgUrl(producto.imagen_producto)}')">`
              : `<div class="sin-imagen"><i class="fas fa-image"></i><span>Sin imagen</span></div>`
          }
        </div>
        <div class="producto-info">
          <h3 class="producto-nombre">${producto.nombre_producto}</h3>
          <p class="producto-descripcion">${producto.descripcion_producto}</p>
          <div class="producto-detalles">
            <span class="producto-precio">$${Number.parseFloat(producto.precio).toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }</span>
            <span class="producto-stock ${producto.stock <= 0 ? "sin-stock" : producto.stock <= 10 ? "poco-stock" : "con-stock"}">
              Stock: ${producto.stock}
            </span>
          </div>
          <p class="producto-categoria">${obtenerNombreCategoria(producto.id_categoria,producto.nombre_categoria)}</p>
        </div>
        <div class="producto-acciones">
          <button class="btn-editar" onclick="editarProducto(${producto.id_producto})" title="Editar producto">
            <i class="fas fa-edit"></i> Editar
          </button>
          <button class="btn-eliminar" onclick="eliminarProducto(${producto.id_producto})" title="Eliminar producto">
            <i class="fas fa-trash"></i> Eliminar
          </button>
        </div>
      `
      productosCards.appendChild(card)
    })
  }

  function cargarProductosTabla(productos) {
    const tabla = document.getElementById("lista-productos")
    if (!tabla) return

    const tbody = tabla.querySelector("tbody")
    tbody.innerHTML = ""

    if (productos.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="9" style="text-align: center; padding: 20px; color: #666;">
            No hay productos registrados
          </td>
        </tr>
      `
      return
    }

    productos.forEach((producto) => {
      const tr = document.createElement("tr")
      tr.style.borderBottom = "1px solid #eee"

      tr.innerHTML = `
        <td style="text-align: center;">
          <input type="checkbox" class="producto-checkbox" value="${producto.id_producto}" onchange="actualizarSeleccion()">
        </td>
        <td style="font-weight: bold;">${producto.id_producto}</td>
        <td style="text-align: center;">
          ${
            producto.imagen_producto
              ? `<img src="${getImgUrl(producto.imagen_producto)}" 
                  alt="Imagen" 
                  style="width: 50px; height: 50px; object-fit: cover; border-radius: 5px; cursor: pointer;"
                  onclick="mostrarImagenGrande('${getImgUrl(producto.imagen_producto)}')">`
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
        <td style="color: #e8491d; font-weight: bold;">$${Number.parseFloat(producto.precio).toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }</td>
        <td style="text-align: center;">
          <span style="background: ${producto.stock > 10 ? "#d4edda" : producto.stock > 0 ? "#fff3cd" : "#f8d7da"}; 
                      color: ${producto.stock > 10 ? "#155724" : producto.stock > 0 ? "#856404" : "#721c24"}; 
                      padding: 2px 8px; border-radius: 12px; font-size: 12px;">
            ${producto.stock}
          </span>
        </td>
        <td>${obtenerNombreCategoria(producto.id_categoria,producto.nombre_categoria)}</td>
        <td style="text-align: center;">
          <button class="btn-icon btn-editar" onclick="editarProducto(${producto.id_producto})" title="Editar producto">
            <i class="fas fa-edit"></i>
          </button>
          <button class="btn-icon btn-eliminar" onclick="eliminarProducto(${producto.id_producto})" title="Eliminar producto">
            <i class="fas fa-trash"></i>
          </button>
        </td>
      `

      tbody.appendChild(tr)
    })

    actualizarBotonEliminarMultiples()
  }

  // ← PREVENIR ENVÍOS MÚLTIPLES
  let enviandoFormulario = false

  function guardarProducto(e) {
    e.preventDefault()

    // ← PREVENIR MÚLTIPLES ENVÍOS
    if (enviandoFormulario) {
      console.log("Ya se está enviando el formulario, ignorando...")
      return
    }

    const formData = new FormData(formularioProducto)
      if (!formData.get("categoria") && formData.get("id_categoria")) {
      formData.append("categoria", formData.get("id_categoria"));
      }
      if (!formData.has("destacado")) formData.append("destacado", "0");
    const submitBtn = btnGuardarProducto

    enviandoFormulario = true
    submitBtn.disabled = true
    const textoOriginal = submitBtn.innerHTML
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Guardando...'

    // ← VERIFICAR SI ESTAMOS EDITANDO
    let url, method
    if (editandoProducto && productoEditandoId) {
      url = `${API_URL}/productos/${productoEditandoId}`
      method = "PUT"
      console.log("EDITANDO producto ID:", productoEditandoId)
    } else {
      url = `${API_URL}/productos`
      method = "POST"
      console.log("CREANDO nuevo producto")
    }

    console.log("Enviando:", method, url)

    const token = localStorage.getItem("token");
    fetch(url, {
      method,
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    })
    .then(async (res) => {
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = typeof data.error === "string" ? data.error : data.message || "Error HTTP " + res.status;
        throw new Error(msg);
      }
      return data;
    })
      .then((data) => {
        console.log("Datos recibidos:", data)

        const mensaje = editandoProducto ? "Producto actualizado exitosamente" : "Producto creado exitosamente"

        mostrarMensaje(`✅ ${mensaje}`, "exito")
        ocultarFormularioProducto()

        // ← RECARGAR PRODUCTOS DESPUÉS DE GUARDAR
        setTimeout(() => {
          cargarProductos()
        }, 500)
      })
      .catch((error) => {
        console.error("Error:", error)
        mostrarMensaje(`❌ Error: ${error.error || error.message || "No se pudo guardar"}`, "error")
      })
      .finally(() => {
        enviandoFormulario = false
        submitBtn.disabled = false
        submitBtn.innerHTML = textoOriginal
      })
  }

  // ========== FUNCIONES GLOBALES PARA SELECCIÓN MÚLTIPLE ==========
  window.seleccionarTodos = () => {
    const selectAll = document.getElementById("selectAll")
    const checkboxes = document.querySelectorAll(".producto-checkbox")

    checkboxes.forEach((checkbox) => {
      checkbox.checked = selectAll.checked
    })

    actualizarSeleccion()
  }

  window.actualizarSeleccion = () => {
    const checkboxes = document.querySelectorAll(".producto-checkbox:checked")
    productosSeleccionados.clear()

    checkboxes.forEach((checkbox) => {
      productosSeleccionados.add(Number.parseInt(checkbox.value))
    })

    actualizarBotonEliminarMultiples()
  }

  function actualizarBotonEliminarMultiples() {
    let btnEliminar = document.getElementById("btnEliminarSeleccionados")

    if (productosSeleccionados.size === 0) {
      if (btnEliminar) {
        btnEliminar.style.display = "none"
      }
      return
    }

    if (!btnEliminar) {
      btnEliminar = document.createElement("button")
      btnEliminar.id = "btnEliminarSeleccionados"
      btnEliminar.className = "boton-panel"
      btnEliminar.style.backgroundColor = "#dc3545"
      btnEliminar.style.marginTop = "10px"
      btnEliminar.onclick = eliminarProductosSeleccionados

      const filtros = document.getElementById("productos-filtros")
      if (filtros) {
        filtros.parentNode.insertBefore(btnEliminar, filtros.nextSibling)
      }
    }

    btnEliminar.style.display = "block"
    btnEliminar.innerHTML = `<i class="fas fa-trash"></i> Eliminar Seleccionados (${productosSeleccionados.size})`
  }

  window.eliminarProductosSeleccionados = () => {
    if (productosSeleccionados.size === 0) return

    if (confirm(`¿Estás seguro de eliminar ${productosSeleccionados.size} producto(s)?`)) {
      const promesas = Array.from(productosSeleccionados).map((id) =>
        fetch(`${API_URL}/productos/${id}`, {
          method: "DELETE",
          headers: getAuthHeader(),
        }),
      )

      Promise.all(promesas)
        .then(() => {
          mostrarMensaje(`✅ ${productosSeleccionados.size} producto(s) eliminado(s)`, "exito")
          productosSeleccionados.clear()
          document.getElementById("selectAll").checked = false
          cargarProductos()
        })
        .catch(() => {
          mostrarMensaje("❌ Error al eliminar algunos productos", "error")
        })
    }
  }

  // ========== FUNCIONES GLOBALES ==========

  window.mostrarFormularioNuevoProducto = () => {
    resetearFormularioProducto()
    mostrarFormularioProducto()
  }

  window.editarProducto = (id) => {
    console.log("Editando producto ID:", id)

    fetch(`${API_URL}/productos/${id}`)
      .then((response) => response.json())
      .then((producto) => {
        console.log("Producto a editar:", producto)

        editandoProducto = true
        productoEditandoId = id

        // Llenar formulario
        document.getElementById("producto-id").value = producto.id_producto
        document.getElementById("nombre_producto").value = producto.nombre_producto
        document.getElementById("descripcion").value = producto.descripcion_producto
        document.getElementById("precio").value = producto.precio
        document.getElementById("stock").value = producto.stock
        document.getElementById("categoria").value = producto.id_categoria

        // Mostrar imagen actual si existe
        if (producto.imagen_producto) {
          const imagenActualContainer = document.getElementById("imagen-actual-container")
          const imagenActualPreview = document.getElementById("imagen-actual-preview")

          imagenActualContainer.style.display = "block"
          imagenActualPreview.innerHTML = `
            <img src="${getImgUrl(producto.imagen_producto)}" 
                alt="Imagen actual" 
                style="max-width: 150px; border-radius: 5px; cursor: pointer; border: 2px solid #ddd;"
                onclick="mostrarImagenGrande(${getImgUrl(producto.imagen_producto)}')">
            <p style="font-size: 12px; color: #666; margin-top: 5px;">
              Deja el campo de imagen vacío para mantener la imagen actual
            </p>
          `
        }

        // Hacer imagen opcional en edición
        const imagenInput = document.getElementById("imagen_producto")
        imagenInput.removeAttribute("required")

        // Cambiar textos
        formularioTitulo.textContent = "Editar Producto"
        btnGuardarProducto.innerHTML = '<i class="fas fa-save"></i> Actualizar Producto'

        mostrarFormularioProducto()
        mostrarMensaje("Editando producto. Modifica los campos necesarios.", "info")
      })
      .catch((error) => {
        console.error("Error al cargar producto:", error)
        mostrarMensaje("Error al cargar datos del producto", "error")
      })
  }

  window.eliminarProducto = (id) => {
    if (confirm("¿Estás seguro de eliminar este producto? Esta acción no se puede deshacer.")) {
      fetch(`${API_URL}/productos/${id}`, {
        method: "DELETE",
        headers: getAuthHeader(),
      })
        .then((response) => {
          if (!response.ok) throw new Error("Error al eliminar")
          return response.json()
        })
        .then(() => {
          mostrarMensaje("✅ Producto eliminado exitosamente", "exito")
          cargarProductos()
        })
        .catch((error) => {
          console.error("Error al eliminar:", error)
          mostrarMensaje("❌ Error al eliminar producto", "error")
        })
    }
  }

  window.mostrarImagenGrande = (src) => {
    const modal = document.createElement("div")
    modal.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0,0,0,0.8); display: flex; justify-content: center; align-items: center;
      z-index: 9999; cursor: pointer;
    `

    const img = document.createElement("img")
    img.src = src
    img.style.cssText = "max-width: 90%; max-height: 90%; border-radius: 10px;"

    modal.appendChild(img)
    modal.onclick = () => document.body.removeChild(modal)
    document.body.appendChild(modal)
  }

  // ========== EXPORTAR EN PLANILLAS ==========
  window.exportarTablaExcel = () => {
    fetch(`${API_URL}/productos`)
      .then((response) => response.json())
      .then((data) => {
        let productos = []
        if (Array.isArray(data)) {
          productos = data
        } else if (data && Array.isArray(data.productos)) {
          productos = data.productos
        } else {
          throw new Error("Error al obtener datos")
        }

        if (productos.length === 0) {
          mostrarMensaje("No hay productos para exportar", "info")
          return
        }

        const datosExcel = productos.map((producto) => {
          const stockStatus = producto.stock > 10 ? "Con Stock" : producto.stock > 0 ? "Poco Stock" : "Sin Stock"
          const stockColor = producto.stock > 10 ? "Verde" : producto.stock > 0 ? "Amarillo" : "Rojo"

          return {
            ID: producto.id_producto,
            Nombre: producto.nombre_producto,
            Descripción: producto.descripcion_producto,
            Precio: Number.parseFloat(producto.precio).toFixed(2),
            Stock: producto.stock,
            "Estado Stock": stockStatus,
            "Color Stock": stockColor,
            Categoría: obtenerNombreCategoria(producto.id_categoria,producto.nombre_categoria),
            "Tiene Imagen": producto.imagen_producto ? "Sí" : "No",
            "Fecha Creación": producto.fecha_creacion ? new Date(producto.fecha_creacion).toLocaleDateString() : "N/A",
            Activo: producto.activo ? "Sí" : "No",
          }
        })

        const headers = Object.keys(datosExcel[0])
        const csvContent = [
          headers.join(","),
          ...datosExcel.map((row) => headers.map((header) => `"${row[header]}"`).join(",")),
        ].join("\n")

        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
        const link = document.createElement("a")
        const url = URL.createObjectURL(blob)

        const fechaHoy = new Date().toISOString().split("T")[0]
        const nombreArchivo = `productos_casa_muebla_${fechaHoy}.csv`

        link.setAttribute("href", url)
        link.setAttribute("download", nombreArchivo)
        link.style.visibility = "hidden"
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)

        mostrarMensaje(
          "✅ Archivo descargado. Para abrirlo en Google Sheets: 1) Ve a sheets.google.com 2) Archivo > Importar > Subir > Selecciona el archivo descargado",
          "exito",
        )

        // ← MEJORAR APERTURA DE GOOGLE SHEETS
        setTimeout(() => {
          if (confirm("¿Quieres abrir Google Sheets para importar el archivo?")) {
            // ← USAR LOCATION.HREF EN LUGAR DE WINDOW.OPEN PARA EVITAR POPUP BLOCKER
            const googleSheetsUrl = "https://sheets.google.com/create"
            const newWindow = window.open(googleSheetsUrl, "_blank", "noopener,noreferrer")

            if (!newWindow) {
              // Si el popup fue bloqueado, mostrar instrucciones
              alert("Popup bloqueado. Ve manualmente a: https://sheets.google.com")
            }
          }
        }, 2000)
      })
      .catch((error) => {
        console.error("Error al exportar:", error)
        mostrarMensaje("❌ Error al exportar tabla", "error")
      })
  }

    // ========== EXPORTAR OTRAS SECCIONES A CSV (GOOGLE SHEETS / EXCEL) ==========
    window.exportarSeccionCSV = (tipo) => {
      let datos = [];
      if (tipo === "usuarios") datos = usuariosCache;
      if (tipo === "pedidos") datos = pedidosCache;
      if (tipo === "proveedores") {
        const filas = document.querySelectorAll("#lista-proveedores tbody tr");
        filas.forEach((tr) => {
          const c = tr.querySelectorAll("td");
          if (c.length >= 5) {
            datos.push({
              ID: c[0].innerText,
              Proveedor: c[1].innerText.replace(/\n/g, " "),
              Email: c[2].innerText,
              Telefono: c[3].innerText,
              Material: c[4].innerText,
            });
          }
        });
      }
  
      if (!datos || datos.length === 0) {
        alert("No hay datos cargados para exportar en " + tipo);
        return;
      }
  
      const headers = Object.keys(datos[0]).filter((k) => k !== "password");
      const csv = [
        headers.join(","),
        ...datos.map((row) => headers.map((h) => '"' + String(row[h] ?? "").replace(/"/g, '""') + '"').join(",")),
      ].join("\n");
  
      const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = tipo + "_casa_muebla_" + new Date().toISOString().split("T")[0] + ".csv";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };
  

  // ========== FILTROS ==========

  function aplicarFiltros() {
    const busqueda = document.getElementById("buscar-producto").value.toLowerCase()
    const categoria = document.getElementById("filtro-categoria").value
    const stock = document.getElementById("filtro-stock").value

    if (vistaActual === "cards") {
      const cards = document.querySelectorAll(".producto-card")
      cards.forEach((card) => {
        const nombre = card.querySelector(".producto-nombre").textContent.toLowerCase()
        const descripcion = card.querySelector(".producto-descripcion").textContent.toLowerCase()
        const categoriaCard = card.querySelector(".producto-categoria").textContent
        const stockText = card.querySelector(".producto-stock").textContent
        const stockCard = Number.parseInt(stockText.match(/\d+/)[0])

        let mostrar = true

        if (busqueda && !nombre.includes(busqueda) && !descripcion.includes(busqueda)) {
          mostrar = false
        }

        if (categoria && !categoriaCard.includes(obtenerNombreCategoria(Number.parseInt(categoria)))) {
          mostrar = false
        }

        if (stock) {
          switch (stock) {
            case "sin_stock":
              if (stockCard > 0) mostrar = false
              break
            case "poco_stock":
              if (stockCard > 10) mostrar = false
              break
            case "con_stock":
              if (stockCard <= 10) mostrar = false
              break
          }
        }

        card.style.display = mostrar ? "block" : "none"
      })
    } else {
      const filas = document.querySelectorAll("#lista-productos tbody tr")
      filas.forEach((fila) => {
        if (fila.cells.length < 9) return

        const nombre = fila.cells[3].textContent.toLowerCase()
        const descripcion = fila.cells[4].textContent.toLowerCase()
        const categoriaFila = fila.cells[7].textContent
        const stockFila = Number.parseInt(fila.cells[6].textContent.trim())

        let mostrar = true

        if (busqueda && !nombre.includes(busqueda) && !descripcion.includes(busqueda)) {
          mostrar = false
        }

        if (categoria && !categoriaFila.includes(obtenerNombreCategoria(Number.parseInt(categoria)))) {
          mostrar = false
        }

        if (stock) {
          switch (stock) {
            case "sin_stock":
              if (stockFila > 0) mostrar = false
              break
            case "poco_stock":
              if (stockFila > 10) mostrar = false
              break
            case "con_stock":
              if (stockFila <= 10) mostrar = false
              break
          }
        }

        fila.style.display = mostrar ? "" : "none"
      })
    }
  }

  function limpiarFiltros() {
    document.getElementById("buscar-producto").value = ""
    document.getElementById("filtro-categoria").value = ""
    document.getElementById("filtro-stock").value = ""
    aplicarFiltros()
  }

  // ========== VISTA PREVIA DE IMAGEN ==========

  function configurarVistaPrevia() {
    const imagenInput = document.getElementById("imagen_producto")
    const imagenPreview = document.getElementById("imagen-preview")

    if (imagenInput && imagenPreview) {
      imagenInput.addEventListener("change", function () {
        imagenPreview.innerHTML = ""

        Array.from(this.files).forEach(file=>{if(file.size>5*1024*1024){alert("Una imagen supera los 5MB");return;}const img=document.createElement("img");img.src=URL.createObjectURL(file);img.style.cssText="width:85px;height:85px;object-fit:cover;border-radius:6px;border:2px solid #ddd;margin:4px;";img.onload=()=>URL.revokeObjectURL(img.src);imagenPreview.appendChild(img);});
      })
    }
  }

  // ========== CARGAR OTROS DATOS ==========

      // ========== GESTIÓN DE USUARIOS ==========
  let usuariosCache = []

  function cargarUsuarios() {
    fetch(API_URL + "/usuarios", { headers: getAuthHeader() })
      .then((r) => {
        if (r.status===401||r.status===403){alert("Sesión expirada o sin permisos. Inicia sesión nuevamente.");localStorage.clear();window.location.href="mi-cuenta.html";return;}if (!r.ok) throw new Error("Error al cargar usuarios")
        return r.json()
      })
      .then((data) => {
        const usuarios = Array.isArray(data) ? data : data.usuarios || []
        usuariosCache = usuarios

        const contador = document.querySelector(".dashboard-card:nth-child(1) .count")
        if (contador) contador.textContent = usuarios.length

        // Llenar selector de clientes en el formulario de Pedidos
        const selectCliente = document.getElementById("id_cliente")
        if (selectCliente) {
          selectCliente.innerHTML = '<option value="">Seleccionar cliente...</option>'
          usuarios.forEach((u) => {
            const opt = document.createElement("option")
            opt.value = u.id_usuario
            opt.textContent = u.nombre_usuario + " (" + u.email_usuario + " - " + u.rol + ")"
            selectCliente.appendChild(opt)
          })
        }

        // Actualizar actividad reciente en Dashboard
        actualizarDashboardResumen()

        const tbody = document.querySelector("#lista-usuarios tbody")
        if (!tbody) return
        tbody.innerHTML = ""

        if (usuarios.length === 0) {
          tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">No hay usuarios registrados</td></tr>'
          return
        }

        usuarios.forEach((u, index) => {
          const tr = document.createElement("tr")
          tr.innerHTML =
            "<td><input type=\"checkbox\" class=\"usuario-chk\" value=\""+u.id_usuario+"\" onchange=\"actualizarSelUsuarios()\"></td><td>"+u.id_usuario+"</td><td><img src=\""+(u.foto_perfil||"./images/logo sin fondo.png")+"\" onerror=\"this.src='./images/logo sin fondo.png'\" style=\"width:38px;height:38px;border-radius:50%;object-fit:cover;border:2px solid #d96b27;\"></td><td ondblclick=\"edicionRapidaUsuario("+u.id_usuario+",'nombre_usuario',this)\" title=\"Doble clic para editar\" style=\"cursor:pointer;\">"+u.nombre_usuario+"</td><td title=\"El email no se edita aquí\">"+u.email_usuario+"</td><td ondblclick=\"edicionRapidaUsuario("+u.id_usuario+",'rol',this)\" title=\"Doble clic para cambiar rol\" style=\"text-transform:capitalize;font-weight:600;cursor:pointer;\">"+u.rol+"</td><td class=\"acciones-celda\"><button class=\"btn-icon btn-editar\" onclick=\"editarUsuario("+u.id_usuario+")\"><i class=\"fas fa-edit\"></i></button><button class=\"btn-icon btn-eliminar\" onclick=\"eliminarUsuario("+u.id_usuario+")\"><i class=\"fas fa-trash\"></i></button></td>" +
            "<td><img src=\""+(u.foto_perfil||"./images/logo sin fondo.png")+"\" onerror=\"this.src='./images/logo sin fondo.png'\" style=\"width:38px;height:38px;border-radius:50%;object-fit:cover;border:2px solid #d96b27;\"></td><td>"+u.nombre_usuario+"</td>"+
            "<td>" + u.email_usuario + "</td>" +
            '<td style="text-transform: capitalize; font-weight: 600;">' + u.rol + "</td>" +
            '<td class="acciones-celda"><button class="btn-icon btn-editar" onclick="editarUsuario(' + u.id_usuario + ')" title="Editar"><i class="fas fa-edit"></i></button><button class="btn-icon btn-eliminar" onclick="eliminarUsuario(' + u.id_usuario + ')" title="Eliminar"><i class="fas fa-trash"></i></button></td>'
          tbody.appendChild(tr)
          const cardsBox = document.getElementById("usuarios-cards");
          if (cardsBox) {
            if (index === 0) cardsBox.innerHTML = "";
            const fotoU = u.foto_perfil || "./images/logo sin fondo.png";
            cardsBox.innerHTML += `
              <div style="background:#fff;border:1px solid #eee;border-radius:12px;padding:18px;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,0.06);">
                <img src="${fotoU}" onerror="this.src='./images/logo sin fondo.png'" style="width:76px;height:76px;border-radius:50%;object-fit:cover;border:3px solid #d96b27;margin-bottom:10px;">
                <h4 style="margin:4px 0;color:#222;">${u.nombre_usuario}</h4>
                <p style="margin:2px 0;font-size:13px;color:#666;">${u.email_usuario}</p>
                <span style="display:inline-block;margin-top:8px;padding:3px 10px;border-radius:12px;font-size:12px;font-weight:bold;background:#fff3e0;color:#d96b27;text-transform:uppercase;">${u.rol}</span><div style="margin-top:12px;display:flex;justify-content:center;gap:8px;"><button class="btn-editar" onclick="editarUsuario(${u.id_usuario})"><i class="fas fa-edit"></i> Editar</button><button class="btn-eliminar" onclick="eliminarUsuario(${u.id_usuario})"><i class="fas fa-trash"></i> Eliminar</button></div>
              </div>`;
          }
        })
      })
      .catch((error) => {
        console.error("Error cargando usuarios:", error)
      })
  }

  window.editarUsuario=(id)=>{const u=usuariosCache.find(x=>x.id_usuario===id);if(!u)return;const f=document.getElementById("formulario-usuario");f.dataset.editId=id;document.getElementById("nombre_usuario").value=u.nombre_usuario;document.getElementById("email_usuario").value=u.email_usuario;const p=document.getElementById("password_usuario");p.value="";p.removeAttribute("required");p.placeholder="Dejar vacio para mantener";document.getElementById("rol_usuario").value=u.rol;const t=document.getElementById("titulo-form-usuario");if(t)t.textContent="Editar Usuario #"+id;const b=document.getElementById("formulario-usuario-container");if(b)b.style.display="block";b.scrollIntoView({behavior:"smooth",block:"start"});};
  function guardarUsuario(e){e.preventDefault();const f=e.target,id=f.dataset.editId,btn=f.querySelector("button[type=submit]"),orig=btn.innerHTML;btn.disabled=true;const fd=new FormData();fd.append("nombre_usuario",document.getElementById("nombre_usuario").value.trim());fd.append("email_usuario",document.getElementById("email_usuario").value.trim());fd.append("rol",document.getElementById("rol_usuario").value);const pass=document.getElementById("password_usuario").value;if(pass&&pass.trim()!=="")fd.append("password",pass);const foto=document.getElementById("foto_usuario")?.files[0];if(foto)fd.append("foto_perfil",foto);fetch(API_URL+"/usuarios"+(id?"/"+id:""),{method:id?"PATCH":"POST",headers:{Authorization:"Bearer "+token},body:fd}).then(async r=>{const res=await r.json().catch(()=>({}));if(!r.ok)throw new Error(res.error||res.message||"Error");return res;}).then(()=>{alert(id?"Usuario actualizado":"Usuario registrado");f.reset();delete f.dataset.editId;const b=document.getElementById("formulario-usuario-container");if(b)b.style.display="none";cargarUsuarios();}).catch(err=>alert(err.message)).finally(()=>{btn.disabled=false;btn.innerHTML=orig;});}

  window.eliminarUsuario = (id) => {
    if (!confirm("¿Estás seguro de eliminar este usuario?")) return
    fetch(API_URL + "/usuarios/" + id, {
      method: "DELETE",
      headers: getAuthHeader(),
    })
      .then((res) => {
        if (!res.ok) throw new Error("Error al eliminar usuario")
        alert("✅ Usuario eliminado")
        cargarUsuarios()
      })
      .catch((error) => alert("❌ " + error.message))
  }

  // ========== GESTIÓN DE PEDIDOS ==========
  let pedidosCache = []

  function guardarPedido(e) {
    e.preventDefault();
    const form = e.target;
    const btnSubmit = form.querySelector('button[type="submit"]');
    const textoOriginal = btnSubmit.innerHTML;
    btnSubmit.disabled = true;
    btnSubmit.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Guardando...';

    const clienteNombre = document.getElementById("nombre_cliente_pedido").value.trim();
    const empleados = document.getElementById("empleados_pedido").value.trim();
    const fechaInicio = document.getElementById("fecha_inicio_pedido").value;
    const modalidad = document.getElementById("modalidad_pago").value;
    const detalle = document.getElementById("notas_pedido").value.trim();

    // Empaquetamos los metadatos extra en notas para no romper el esquema SQL
    const notasCompletas = JSON.stringify({
      cliente: clienteNombre,
      empleados: empleados,
      inicio: fechaInicio,
      modalidad: modalidad,
      detalle: detalle,
    });

    const usuarioEncontrado = usuariosCache.find(
      (u) => u.nombre_usuario.toLowerCase() === clienteNombre.toLowerCase()
    );

    const pedidoData = {
      id_cliente: usuarioEncontrado ? usuarioEncontrado.id_usuario : null,
      estado_pedido: document.getElementById("estado_pedido").value,
      total: Number.parseFloat(document.getElementById("total_pedido").value),
      metodo_pago: document.getElementById("metodo_pago").value,
      fecha_entrega: document.getElementById("fecha_entrega").value,
      direccion_envio: document.getElementById("direccion_envio").value.trim(),
      notas: notasCompletas,
    };

    fetch(API_URL + "/pedidos", {
      method: "POST",
      headers: getAuthHeader(),
      body: JSON.stringify(pedidoData),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || data.message || "Error al crear pedido");
        return data;
      })
      .then(() => {
        alert("✅ Pedido creado exitosamente");
        form.reset();
        const box = document.getElementById("formulario-pedido-container"); if (box) box.style.display = "none"
        cargarPedidos();
      })
      .catch((error) => alert("❌ " + error.message))
      .finally(() => {
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = textoOriginal;
      });
  }

  function cargarPedidos() {
    fetch(API_URL + "/pedidos", { headers: getAuthHeader() })
      .then((r) => r.json())
      .then((data) => {
        const pedidos = Array.isArray(data) ? data : data.pedidos || [];
        pedidosCache = pedidos;
        actualizarDashboardResumen();
        const contador = document.querySelector(".dashboard-card:nth-child(3) .count");
        if (contador) contador.textContent = pedidos.length;

        const tbody = document.querySelector("#lista-pedidos tbody");
        if (!tbody) return;
        tbody.innerHTML = "";

        if (pedidos.length === 0) {
          tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;">No hay pedidos registrados</td></tr>';
          return;
        }

        pedidos.forEach((p) => {
          let meta = {};
          try { meta = JSON.parse(p.notas || "{}"); } catch { meta = { detalle: p.notas }; }

          const cliente = meta.cliente || ("Cliente #" + (p.id_cliente || "S/R"));
          const empleados = meta.empleados || "-";
          const fInicio = meta.inicio ? new Date(meta.inicio).toLocaleDateString("es-AR") : "-";
          const fEntrega = p.fecha_entrega ? new Date(p.fecha_entrega).toLocaleDateString("es-AR") : "-";
          const pagoInfo = (p.metodo_pago || "-") + (meta.modalidad ? " (" + meta.modalidad + ")" : "");
          const estado = p.estado_pedido || "pendiente";
          const total = "$" + Number.parseFloat(p.total || 0).toFixed(2);

          const badgeAvance = meta.avance
            ? `<br><span style="color:#1b5e20;font-size:12px;">🔨 Avance: ${meta.avance}</span>`
            : "";
          const badgeMaterial = meta.material_faltante
            ? `<br><span style="background:#ffebee;color:#c62828;padding:2px 6px;border-radius:4px;font-size:12px;font-weight:bold;">⚠️ FALTA MATERIAL: ${meta.material_faltante}</span>`
            : "";

          const tr = document.createElement("tr");
          tr.innerHTML =
            "<td>#" + p.id_pedido + "</td>" +
            "<td><strong>" + cliente + "</strong><br><small>" + (meta.detalle || "") + "</small>" + badgeAvance + badgeMaterial + "</td>" +
            "<td>" + empleados + "</td>" +
    
            "<td>Inicio: " + fInicio + "<br>Entrega: " + fEntrega + "</td>" +
            "<td>" + pagoInfo + "</td>" +
            '<td><select onchange="cambiarEstadoPedido(' + p.id_pedido + ', this.value, this)" style="padding:4px; border-radius:4px;">' +
              '<option value="pendiente"' + (estado === "pendiente" ? " selected" : "") + ">Pendiente</option>" +
              '<option value="en_proceso"' + (estado === "en_proceso" ? " selected" : "") + ">En Proceso</option>" +
              '<option value="completado"' + (estado === "completado" ? " selected" : "") + ">Completado</option>" +
              '<option value="cancelado"' + (estado === "cancelado" ? " selected" : "") + ">Cancelado</option>" +
            "</select></td>" +
            "<td>" + total + "</td>" +
            '<td class="acciones-celda"><button class="btn-icon btn-editar" onclick="editarPedido(' + p.id_pedido + ')" title="Editar"><i class="fas fa-edit"></i></button><button class="btn-icon btn-eliminar" onclick="eliminarPedido(' + p.id_pedido + ')" title="Eliminar"><i class="fas fa-trash"></i></button></td>';
          tbody.appendChild(tr);
        });
      })
      .catch((err) => console.error("Error pedidos:", err));
  }

  window.cambiarEstadoPedido = (id, nuevoEstado, selectEl) => {
    const pedidoActual = pedidosCache.find((p) => p.id_pedido === id);
    if (!pedidoActual) return;

    let notasActualizadas = pedidoActual.notas || "";

    // Validar si se marca completado antes de la fecha prevista
    if (nuevoEstado === "completado" && pedidoActual.fecha_entrega) {
      const hoy = new Date().toISOString().split("T")[0];
      const entregaPrevista = pedidoActual.fecha_entrega.split("T")[0];
      if (hoy < entregaPrevista) {
        const anticipado = confirm(
          "⚠️ La fecha de entrega prevista es el " + entregaPrevista + ". ¿Confirmas que el trabajo se entregó ANTES de la fecha prevista?"
        );
        if (!anticipado) {
          selectEl.value = pedidoActual.estado_pedido;
          return;
        }
        try {
          const meta = JSON.parse(notasActualizadas || "{}");
          meta.detalle = (meta.detalle || "") + " [Entregado antes de fecha prevista]";
          notasActualizadas = JSON.stringify(meta);
        } catch {}
      }
    }

    fetch(API_URL + "/pedidos/" + id, {
      method: "PUT",
      headers: getAuthHeader(),
      body: JSON.stringify({
        id_cliente: pedidoActual.id_cliente,
        estado_pedido: nuevoEstado,
        total: pedidoActual.total,
        metodo_pago: pedidoActual.metodo_pago,
        notas: notasActualizadas,
        direccion_envio: pedidoActual.direccion_envio,
        fecha_entrega: pedidoActual.fecha_entrega ? pedidoActual.fecha_entrega.split("T")[0] : null,
      }),
    })
      .then((res) => {
        if (!res.ok) throw new Error("Error al actualizar estado");
        alert("✅ Estado del pedido #" + id + " actualizado");
        cargarPedidos();
      })
      .catch((error) => {
        alert("❌ " + error.message);
        cargarPedidos();
      });
  };

  window.eliminarPedido = (id) => {
    if (!confirm("¿Estás seguro de eliminar este pedido?")) return
    fetch(API_URL + "/pedidos/" + id, {
      method: "DELETE",
      headers: getAuthHeader(),
    })
      .then((res) => {
        if (!res.ok) throw new Error("Error al eliminar pedido")
        alert("✅ Pedido eliminado")
        cargarPedidos()
      })
      .catch((error) => alert("❌ " + error.message))
  }

  // ========== GESTIÓN DE PROVEEDORES ==========
  function cargarProveedores() {
    fetch(API_URL + "/proveedores", { headers: getAuthHeader() })
      .then((r) => {
        if (!r.ok) throw new Error("Error al cargar proveedores")
        return r.json()
      })
      .then((data) => {
        const proveedores = Array.isArray(data) ? data : data.proveedores || []
        const contador = document.querySelector(".dashboard-card:nth-child(4) .count")
        if (contador) contador.textContent = proveedores.length

        const tbody = document.querySelector("#lista-proveedores tbody")
        if (!tbody) return
        tbody.innerHTML = ""

        if (proveedores.length === 0) {
          tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;">No hay proveedores registrados</td></tr>'
          return
        }

        proveedores.forEach((prov) => {
          const tr = document.createElement("tr")
          tr.innerHTML =
            "<td>" + prov.id_proveedor + "</td>" +
            "<td><strong>" + prov.nombre_proveedor + "</strong><br><small>Contacto: " + (prov.contacto_nombre || "-") + "</small></td>" +
            "<td>" + (prov.contacto_email || "-") + "</td>" +
            "<td>" + (prov.contacto_telefono || "-") + "</td>" +
            '<td>'+((prov.notas||"").match(/Materiales:\s*([^|]+)/)?.[1]?.trim()||prov.tipo_material||"-")+"</td><td>"+((prov.notas||"").match(/\|\s*([^|-]+)/)?.[1]?.trim()||"-")+"</td><td>"+((prov.notas||"").includes(" - ")?(prov.notas||"").split(" - ").slice(1).join(" - ").trim():"-")+"</td>" +
            '<td class="acciones-celda"><button class="btn-icon btn-editar" onclick="editarProveedor(' + prov.id_proveedor + ')" title="Editar"><i class="fas fa-edit"></i></button><button class="btn-icon btn-eliminar" onclick="eliminarProveedor(' + prov.id_proveedor + ')" title="Eliminar"><i class="fas fa-trash"></i></button></td>'
          tbody.appendChild(tr)
        })
      })
      .catch((error) => {
        console.error("Error cargando proveedores:", error)
      })
  }

  window.toggleFormSeccion = (boxId) => {
    const box = document.getElementById(boxId);
    if (!box) return;
    box.style.display = box.style.display === "none" ? "block" : "none";
  };

  function guardarProveedor(e) {
    e.preventDefault();
    const form = e.target;
    const btnSubmit = form.querySelector('button[type="submit"]');
    const textoOriginal = btnSubmit.innerHTML;
    btnSubmit.disabled = true;
    btnSubmit.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Guardando...';

    const materialesMarcados = Array.from(
      document.querySelectorAll("#materiales-checkboxes input:checked")
    ).map((cb) => cb.value);

    if (materialesMarcados.length === 0) {
      alert("Selecciona al menos un tipo de material");
      btnSubmit.disabled = false;
      btnSubmit.innerHTML = textoOriginal;
      return;
    }

    // Compatibilidad con el ENUM de TiDB ('madera','metal','vidrio','textil','otro')
    const enumPermitidos = ["madera", "metal", "vidrio", "textil"];
    const primerLower = materialesMarcados[0].toLowerCase();
    const tipoEnum = materialesMarcados.length === 1 && enumPermitidos.includes(primerLower) ? primerLower : "otro";

    const calificacion = document.getElementById("calificacion_proveedor").value;
    const obs = document.getElementById("notas_proveedor").value.trim();
    const detalleCompleto = "Materiales: " + materialesMarcados.join(", ") + " | " + calificacion + (obs ? " - " + obs : "");

    const proveedorData = {
      nombre_proveedor: document.getElementById("nombre_proveedor").value.trim(),
      contacto_nombre: document.getElementById("contacto_nombre").value.trim(),
      contacto_email: document.getElementById("email_proveedor").value.trim(),
      contacto_telefono: document.getElementById("telefono_proveedor").value.trim(),
      direccion: document.getElementById("direccion_proveedor").value.trim(),
      tipo_material: tipoEnum,
      notas: detalleCompleto,
    };

    fetch(API_URL + "/proveedores", {
      method: "POST",
      headers: getAuthHeader(),
      body: JSON.stringify(proveedorData),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || data.message || "Error al guardar proveedor");
        return data;
      })
      .then(() => {
        alert("✅ Proveedor agregado exitosamente");
        form.reset();
        const box = document.getElementById("formulario-proveedor-container");
        if (box) box.style.display = "none";
        cargarProveedores();
      })
      .catch((error) => {
        console.error("Error:", error);
        alert("❌ " + error.message);
      })
      .finally(() => {
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = textoOriginal;
      });
  }

  window.eliminarProveedor = (id) => {
    if (!confirm("¿Estás seguro de eliminar este proveedor?")) return
    fetch(API_URL + "/proveedores/" + id, {
      method: "DELETE",
      headers: getAuthHeader(),
    })
      .then((res) => {
        if (!res.ok) throw new Error("Error al eliminar proveedor")
        alert("✅ Proveedor eliminado")
        cargarProveedores()
      })
      .catch((error) => alert("❌ " + error.message))
  }

  // ========== DASHBOARD DINÁMICO ==========
  function actualizarDashboardResumen() {
    const pendingList = document.querySelector(".pending-list")
    if (pendingList) {
      const pendientes = pedidosCache.filter((p) => p.estado_pedido === "pendiente" || p.estado_pedido === "en_proceso")
      if (pendientes.length === 0) {
        pendingList.innerHTML = '<li><span class="pending-text">No hay pedidos pendientes</span></li>'
      } else {
        pendingList.innerHTML = pendientes.slice(0, 5).map((p) => {
          const clienteObj = usuariosCache.find((u) => u.id_usuario === p.id_cliente)
          const nombre = clienteObj ? clienteObj.nombre_usuario : "Cliente #" + p.id_cliente
          return '<li><span class="pending-id">#' + p.id_pedido + '</span> <span class="pending-client">' + nombre + '</span> <span class="pending-status">' + p.estado_pedido + '</span></li>'
        }).join("")
      }
    }

    const activityList = document.querySelector(".activity-list")
    if (activityList) {
      const items = []
      pedidosCache.slice(0, 2).forEach((p) => {
        items.push('<li><span class="activity-time">Pedido</span> <span class="activity-text">Pedido #' + p.id_pedido + ' (' + p.estado_pedido + ') - $' + Number.parseFloat(p.total || 0).toFixed(2) + '</span></li>')
      })
      usuariosCache.slice(-2).forEach((u) => {
        items.push('<li><span class="activity-time">Usuario</span> <span class="activity-text">' + u.nombre_usuario + ' (' + u.rol + ')</span></li>')
      })
      productosData.slice(0, 2).forEach((prod) => {
        items.push('<li><span class="activity-time">Producto</span> <span class="activity-text">' + prod.nombre_producto + ' (Stock: ' + prod.stock + ')</span></li>')
      })
      if (items.length > 0) {
        activityList.innerHTML = items.slice(0, 5).join("")
      }
    }
  }

      
  // ========== INICIALIZACIÓN ==========

  function inicializarPanel() {
    const uActual = JSON.parse(localStorage.getItem("usuario") || "{}");
    const primerNombre = (uActual.nombre_usuario || "Admin").trim().split(" ")[0];
    const headerNombre = document.getElementById("nombre-usuario");
    const headerAvatar = document.getElementById("header-avatar");
    if (headerNombre) headerNombre.textContent = primerNombre;
    if (headerAvatar) {
      headerAvatar.src = uActual.foto_perfil || "./images/logo sin fondo.png";
      headerAvatar.onerror = function () { this.src = "./images/logo sin fondo.png"; };
    }
    
    // Logout
    if (btnLogout) {
      btnLogout.addEventListener("click", () => {
        localStorage.removeItem("token")
        localStorage.removeItem("usuario")
        localStorage.removeItem("seccionActiva")
        localStorage.removeItem("vistaProductos")
        window.location.href = "mi-cuenta.html"
      })
    }

    // Navegación
    panelNavButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        cambiarSeccion(btn.dataset.section)
      })
    })

    // Cards clickeables para navegar
    document.querySelectorAll(".dashboard-card").forEach((card, index) => {
      card.style.cursor = "pointer"
      card.addEventListener("click", () => {
        const secciones = ["usuarios", "productos", "pedidos", "proveedores"]
        if (secciones[index]) {
          cambiarSeccion(secciones[index])
        }
      })
    })

    // Eventos de productos
    if (btnToggleVista) {
      btnToggleVista.addEventListener("click", toggleVista)
    }

    const btnVistaUsuarios = document.getElementById("btn-toggle-vista-usuarios");
  if (btnVistaUsuarios) {
    btnVistaUsuarios.addEventListener("click", () => {
      const cards = document.getElementById("usuarios-cards");
      const tabla = document.querySelector("#usuarios .panel-table-container");
      if (!cards || !tabla) return;
      const mostrandoCards = cards.style.display !== "none";
      cards.style.display = mostrandoCards ? "none" : "grid";
      tabla.style.display = mostrandoCards ? "block" : "none";
    });
  }

    if (btnNuevoProducto) {
      btnNuevoProducto.addEventListener("click", mostrarFormularioNuevoProducto)
    }

    if (btnCancelarProducto) {
      btnCancelarProducto.addEventListener("click", ocultarFormularioProducto)
    }

    if (formularioProducto) {
      // ← ASIGNA DIRECTAMENTE EL EVENTO PARA EVITAR QUE SE REGISTRE DOS VECES
      formularioProducto.onsubmit = guardarProducto
    }

    // Evento para los formularios
    const formularioUsuario = document.getElementById("formulario-usuario");
    if (formularioUsuario) formularioUsuario.onsubmit = guardarUsuario;

    const formularioPedido = document.getElementById("formulario-pedido");
    if (formularioPedido) formularioPedido.onsubmit = guardarPedido;

    const formularioProveedor = document.getElementById("formulario-proveedor");
    if (formularioProveedor) formularioProveedor.onsubmit = guardarProveedor;


    // Filtros
    const buscarInput = document.getElementById("buscar-producto")
    const filtroCategoria = document.getElementById("filtro-categoria")
    const filtroStock = document.getElementById("filtro-stock")
    const btnLimpiarFiltros = document.getElementById("btn-limpiar-filtros")

    if (buscarInput) buscarInput.addEventListener("input", aplicarFiltros)
    if (filtroCategoria) filtroCategoria.addEventListener("change", aplicarFiltros)
    if (filtroStock) filtroStock.addEventListener("change", aplicarFiltros)
    if (btnLimpiarFiltros) btnLimpiarFiltros.addEventListener("click", limpiarFiltros)

    // El toggle del ojito de contraseña de usuario junto a los `.onsubmit`:
    const togglePassUsuario = document.getElementById("toggle-pass-usuario");
    const passUsuarioInput = document.getElementById("password_usuario");
    if (togglePassUsuario && passUsuarioInput) {
      togglePassUsuario.addEventListener("click", () => {
        const esPassword = passUsuarioInput.type === "password";
        passUsuarioInput.type = esPassword ? "text" : "password";
        togglePassUsuario.innerHTML = esPassword ? '<i class="fas fa-eye-slash"></i>' : '<i class="fas fa-eye"></i>';
      });
    }

    // Vista previa de imagen
    configurarVistaPrevia()

    // Cargar datos
    cargarProductos()
    cargarUsuarios()
    cargarPedidos()
    cargarProveedores()

    // Restaurar sección y vista al final
    restaurarSeccionActiva()
    configurarPerfilAdmin()
  }
  
function configurarPerfilAdmin() {
  const token = localStorage.getItem("token"); 
  let u = JSON.parse(localStorage.getItem("usuario") || "{}");

  // 1. Mostrar datos actuales
  const nombreEl = document.getElementById("nombre-admin");
  const emailEl = document.getElementById("email-admin");
  const rolEl = document.getElementById("rol-admin");
  const fotoEl = document.getElementById("foto-perfil");
  const inNombre = document.getElementById("editar-nombre");
  const inEmail = document.getElementById("editar-email");

  if (nombreEl) nombreEl.textContent = u.nombre_usuario || "Administrador";
  if (emailEl) emailEl.textContent = u.email_usuario || "";
  if (rolEl) rolEl.textContent = `Rol: ${u.rol || "admin"}`;
  if (inNombre) inNombre.value = u.nombre_usuario || "";
  if (inEmail) inEmail.value = u.email_usuario || "";
  if (fotoEl) {
    fotoEl.src = u.foto_perfil || "./images/logo sin fondo.png";
    fotoEl.onerror = function () { this.src = "./images/logo sin fondo.png"; };
  }

  // 2. Cambiar foto de perfil (Cloudinary)
  const inputFoto = document.getElementById("nueva-foto");
  if (inputFoto) {
    inputFoto.addEventListener("change", () => {
      if (!inputFoto.files || !inputFoto.files[0]) return;
      const fd = new FormData();
      fd.append("foto_perfil", inputFoto.files[0]);

      fetch(`${API_URL}/usuarios/${u.id_usuario}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      })
        .then((r) => r.json())
        .then((data) => {
          if (data.foto_perfil) {
            u = { ...u, foto_perfil: data.foto_perfil };
            localStorage.setItem("usuario", JSON.stringify(u));
            if (fotoEl) fotoEl.src = data.foto_perfil;
            const headerAv = document.getElementById("header-avatar");
            if (headerAv) headerAv.src = data.foto_perfil;
            alert("✅ Foto de perfil actualizada");
          }
        })
        .catch(() => alert("❌ Error al subir la foto"));
    });
  }

  // 3. Editar nombre / email
  const formEditar = document.getElementById("form-editar-perfil");
  if (formEditar) {
    formEditar.addEventListener("submit", (e) => {
      e.preventDefault();
      const nombre_usuario = inNombre.value.trim();
      const email_usuario = inEmail.value.trim();

      fetch(`${API_URL}/usuarios/${u.id_usuario}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ nombre_usuario, email_usuario }),
      })
        .then((r) => r.json())
        .then(() => {
          u = { ...u, nombre_usuario, email_usuario };
          localStorage.setItem("usuario", JSON.stringify(u));
          if (nombreEl) nombreEl.textContent = nombre_usuario;
          if (emailEl) emailEl.textContent = email_usuario;
          const headerNom = document.getElementById("nombre-usuario");
          if (headerNom) headerNom.textContent = nombre_usuario.split(" ")[0];
          alert("✅ Datos actualizados correctamente");
        })
        .catch(() => alert("❌ Error al actualizar datos"));
    });
  }

  // 4. Cambiar contraseña
  const formPass = document.getElementById("form-cambiar-password");
  if (formPass) {
    formPass.addEventListener("submit", (e) => {
      e.preventDefault();
      const password_actual = document.getElementById("password-actual").value;
      const password_nueva = document.getElementById("password-nueva").value;
      const password_confirmar = document.getElementById("password-confirmar").value;

      if (password_nueva !== password_confirmar) {
        return alert("❌ Las contraseñas nuevas no coinciden");
      }

      fetch(`${API_URL}/auth/change-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ password_actual, password_nueva }),
      })
        .then((r) => r.json())
        .then((data) => {
          if (data.error || data.message?.includes("incorrecta")) throw new Error(data.error || data.message);
          alert("✅ Contraseña cambiada correctamente");
          formPass.reset();
        })
        .catch((err) => alert("❌ " + err.message));
    });
  }
}

  function configurarBotonesModulos() {
    const pares = [
      { btnAbrir: "btn-nuevo-usuario", btnCerrar: "btn-cancelar-usuario", box: "formulario-usuario-container", form: "formulario-usuario" },
      { btnAbrir: "btn-nuevo-pedido", btnCerrar: "btn-cancelar-pedido", box: "formulario-pedido-container", form: "formulario-pedido" },
      { btnAbrir: "btn-nuevo-proveedor", btnCerrar: "btn-cancelar-proveedor", box: "formulario-proveedor-container", form: "formulario-proveedor" },
    ];
  
    pares.forEach(({ btnAbrir, btnCerrar, box, form }) => {
      const abrir = document.getElementById(btnAbrir);
      const cerrar = document.getElementById(btnCerrar);
      const contenedor = document.getElementById(box);
      const formulario = document.getElementById(form);
  
      if (abrir && contenedor) {
        abrir.addEventListener("click", () => {
          if (formulario) {
            formulario.reset();
            delete formulario.dataset.editId;
          }
          contenedor.style.display = "block";
        });
      }
      if (cerrar && contenedor) {
        cerrar.addEventListener("click", () => {
          if (formulario) {
            formulario.reset();
            delete formulario.dataset.editId;
          }
          contenedor.style.display = "none";
        });
      }
    });
  }
  
  // Inicializar todo
  inicializarPanel();
  configurarBotonesModulos();
});


window.edicionRapidaProducto=(id,campo,td)=>{if(td.querySelector("input"))return;const val=td.innerText.trim().replace(/^\$/,"").replace(/,/g,"");const orig=td.innerText.trim();td.innerHTML=`<input type="text" value="${val}" style="width:100%;padding:4px;border:1px solid #d96b27;border-radius:4px;">`;const inp=td.querySelector("input");inp.focus();const guardar=()=>{const nv=inp.value.trim();if(!nv||nv===val){td.innerText=orig;return;}const fd=new FormData();fd.append(campo,nv);fetch(`${API_URL}/productos/${id}`,{method:"PUT",headers:getAuthHeader(),body:fd}).then(r=>r.ok?cargarProductos():alert("Error al actualizar"))};inp.onblur=guardar;inp.onkeydown=e=>{if(e.key==="Enter")inp.blur();if(e.key==="Escape")td.innerText=orig;}};document.addEventListener("change",e=>{if(e.target&&e.target.id==="categoria"){let b=document.getElementById("nueva_categoria_container");if(!b){b=document.createElement("div");b.id="nueva_categoria_container";b.style.marginTop="8px";b.innerHTML=`<input type="text" id="nueva_categoria" name="nueva_categoria" placeholder="Escribe el nombre de la nueva categoría..." style="width:100%;padding:8px;border:1px solid #d96b27;border-radius:6px;">`;e.target.parentNode.appendChild(b);}b.style.display=e.target.value==="10"?"block":"none";}});setInterval(()=>{const tb=document.querySelector("#lista-productos tbody");if(!tb||tb.dataset.enhanced)return;tb.dataset.enhanced="1";tb.querySelectorAll("tr").forEach(tr=>{const tds=tr.querySelectorAll("td");if(tds.length<7)return;const id=tds[0].innerText.trim().replace("#","");tds[2].title="Doble clic para editar nombre";tds[2].style.cursor="pointer";tds[2].ondblclick=()=>edicionRapidaProducto(id,"nombre_producto",tds[2]);tds[4].title="Doble clic para editar precio";tds[4].style.cursor="pointer";tds[4].ondblclick=()=>edicionRapidaProducto(id,"precio",tds[4]);const st=parseInt(tds[5].innerText.trim(),10);if(!isNaN(st)){tds[5].innerHTML=st>10?`<span style="background:#e8f5e9;color:#2e7d32;padding:3px 8px;border-radius:10px;font-size:12px;font-weight:600;">En stock (${st})</span>`:(st>0?`<span style="background:#fff3e0;color:#ef6c00;padding:3px 8px;border-radius:10px;font-size:12px;font-weight:600;">A pedido</span>`:`<span style="background:#ffebee;color:#c62828;padding:3px 8px;border-radius:10px;font-size:12px;font-weight:600;">Sin stock</span>`);}});},800);
setInterval(()=>{const sec=document.getElementById("productos");if(!sec)return;sec.querySelectorAll("tbody tr").forEach(tr=>{if(tr.dataset.dbl)return;const tds=tr.querySelectorAll("td");if(tds.length<6)return;tr.dataset.dbl="1";const id=tds[0].innerText.trim().replace("#","");tds[2].title="Doble clic para editar nombre";tds[2].style.cursor="pointer";tds[2].ondblclick=()=>edicionRapidaProducto(id,"nombre_producto",tds[2]);tds[4].title="Doble clic para editar precio";tds[4].style.cursor="pointer";tds[4].ondblclick=()=>edicionRapidaProducto(id,"precio",tds[4]);});},800);
window.filtrarUsuarios=()=>{const q=(document.getElementById("buscar-usuario")?.value||"").toLowerCase(),rol=document.getElementById("filtro-rol-usuario")?.value||"";document.querySelectorAll("#lista-usuarios tbody tr").forEach(tr=>{if(tr.cells.length<6)return;const txt=tr.innerText.toLowerCase(),r=tr.cells[4].innerText.toLowerCase();tr.style.display=(txt.includes(q)&&(!rol||r.includes(rol)))?"":"none";});};window.toggleAllUsuarios=(el)=>{document.querySelectorAll(".usuario-chk").forEach(c=>c.checked=el.checked);actualizarSelUsuarios();};window.actualizarSelUsuarios=()=>{const n=document.querySelectorAll(".usuario-chk:checked").length,b=document.getElementById("btn-eliminar-usuarios-sel"),c=document.getElementById("btn-cancelar-usuarios-sel");if(b){b.style.display=n>0?"inline-block":"none";b.innerHTML="<i class=\"fas fa-trash\"></i> Eliminar ("+n+")";}if(c)c.style.display=n>0?"inline-block":"none";};window.cancelarSelUsuarios=()=>{document.querySelectorAll(".usuario-chk,#selectAllUsuarios").forEach(x=>x.checked=false);actualizarSelUsuarios();};window.eliminarUsuariosSeleccionados=async()=>{const ids=Array.from(document.querySelectorAll(".usuario-chk:checked")).map(c=>c.value);if(!ids.length||!confirm("¿Eliminar "+ids.length+" usuario(s)?"))return;const tk=localStorage.getItem("token");await Promise.all(ids.map(id=>fetch("/api/usuarios/"+id,{method:"DELETE",headers:{Authorization:"Bearer "+tk}})));alert("Usuarios eliminados");cancelarSelUsuarios();location.reload();};
window.toggleVistaUsuarios=()=>{const c=document.getElementById("usuarios-cards"),t=document.querySelector("#usuarios .panel-table-container"),b=document.getElementById("btn-toggle-vista-usuarios");if(!c||!t)return;const v=c.style.display!=="none";c.style.display=v?"none":"grid";t.style.display=v?"block":"none";if(b)b.innerHTML=v?"<i class=\"fas fa-th-large\"></i> Vista Cards":"<i class=\"fas fa-table\"></i> Vista Tabla";};window.abrirNuevoUsuario=()=>{const f=document.getElementById("formulario-usuario"),b=document.getElementById("formulario-usuario-container"),t=document.getElementById("titulo-form-usuario"),p=document.getElementById("password_usuario"),r=document.getElementById("req-pass-usuario");if(f){f.reset();delete f.dataset.editId;f.querySelector("button[type=submit]").innerHTML="Registrar Usuario";}if(t)t.textContent="Nuevo Usuario";if(p){p.setAttribute("required","");p.placeholder="";}if(r)r.style.display="inline";if(b){b.style.display="block";b.scrollIntoView({behavior:"smooth"});}};window.cerrarFormUsuario=()=>{const f=document.getElementById("formulario-usuario"),b=document.getElementById("formulario-usuario-container");if(f){f.reset();delete f.dataset.editId;}if(b)b.style.display="none";};window.edicionRapidaUsuario=(id,campo,td)=>{if(td.querySelector("input,select"))return;const orig=td.innerText.trim(),tk=localStorage.getItem("token");if(campo==="rol"){td.innerHTML="<select style=\"padding:4px;border:1px solid #d96b27;border-radius:4px;\"><option value=\"admin\">admin</option><option value=\"empleado\">empleado</option></select>";const s=td.querySelector("select");s.value=orig.toLowerCase();s.focus();const g=()=>{const nv=s.value;if(nv===orig.toLowerCase()){td.innerText=orig;return;}fetch("/api/usuarios/"+id,{method:"PATCH",headers:{"Content-Type":"application/json",Authorization:"Bearer "+tk},body:JSON.stringify({rol:nv})}).then(()=>location.reload());};s.onchange=g;s.onblur=g;}else{td.innerHTML="<input type=\"text\" value=\""+orig+"\" style=\"padding:4px;border:1px solid #d96b27;border-radius:4px;width:100%;\">";const i=td.querySelector("input");i.focus();const g=()=>{const nv=i.value.trim();if(!nv||nv===orig){td.innerText=orig;return;}fetch("/api/usuarios/"+id,{method:"PATCH",headers:{"Content-Type":"application/json",Authorization:"Bearer "+tk},body:JSON.stringify({nombre_usuario:nv})}).then(()=>location.reload());};i.onblur=g;i.onkeydown=e=>{if(e.key==="Enter")i.blur();if(e.key==="Escape")td.innerText=orig;};}};window.limpiarFiltrosUsuarios=()=>{const b=document.getElementById("buscar-usuario"),r=document.getElementById("filtro-rol-usuario");if(b)b.value="";if(r)r.value="";filtrarUsuarios();};window.setFiltroRolUsuario=(rol,btn)=>{const i=document.getElementById("filtro-rol-usuario");if(i)i.value=rol;document.querySelectorAll(".filtro-rol-btn").forEach(b=>b.style.background=b===btn?"#d96b27":"#6c757d");filtrarUsuarios();};window.limpiarFiltrosUsuarios=()=>{const b=document.getElementById("buscar-usuario");if(b)b.value="";const first=document.querySelector(".filtro-rol-btn");setFiltroRolUsuario("",first);};