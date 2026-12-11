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
      card.className="producto-card";card.style.borderTop="4px solid #c85a17";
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
        <div class="producto-acciones" style="display:flex;gap:6px;justify-content:space-between;align-items:center;margin-top:10px;"><button onclick="verDetalleProducto(${producto.id_producto})" title="Ver detalle" style="flex:1;background:#17a2b8;color:#fff;border:none;padding:7px 8px;border-radius:6px;cursor:pointer;font-size:13px;font-weight:600;"><i class="fas fa-eye"></i> Ver</button><button class="btn-editar" onclick="editarProducto(${producto.id_producto})" title="Editar producto" style="flex:1;padding:7px 8px;font-size:13px;"><i class="fas fa-edit"></i> Editar</button><button class="btn-eliminar" onclick="eliminarProducto(${producto.id_producto})" title="Eliminar producto" style="flex:1;padding:7px 8px;font-size:13px;"><i class="fas fa-trash"></i> Eliminar</button></div>`;productosCards.appendChild(card)
    })
  }

  let paginaProductos=1;function cargarProductosTabla(productos,pag){const tabla=document.getElementById("lista-productos");if(!tabla)return;const tbody=tabla.querySelector("tbody");tbody.innerHTML="";if(!productos||!productos.length){tbody.innerHTML=`<tr><td colspan="9" style="text-align:center;padding:20px;color:#666;">No hay productos registrados</td></tr>`;return;}const porPag=10,totPag=Math.max(1,Math.ceil(productos.length/porPag));if(pag)paginaProductos=pag;if(paginaProductos>totPag)paginaProductos=totPag;const start=(paginaProductos-1)*porPag,slice=productos.slice(start,start+porPag);slice.forEach(p=>{const tr=document.createElement("tr");tr.style.borderBottom="1px solid #eee";const imgH=p.imagen_producto?`<img src="${getImgUrl(p.imagen_producto)}" alt="Img" style="width:50px;height:50px;object-fit:cover;border-radius:5px;cursor:pointer;" onclick="mostrarImagenGrande('${getImgUrl(p.imagen_producto)}')">`:`<span style="color:#999;font-size:12px;">Sin imagen</span>`;const desc=p.descripcion_producto?.length>50?p.descripcion_producto.substring(0,50)+"...":(p.descripcion_producto||"Sin descripción");const st=Number(p.stock??0);const stBg=st>10?"#d4edda":(st>0?"#fff3cd":"#f8d7da");const stCol=st>10?"#155724":(st>0?"#856404":"#721c24");tr.innerHTML=`<td style="text-align:center;"><input type="checkbox" class="producto-checkbox" value="${p.id_producto}" onchange="actualizarSeleccion()"></td><td style="font-weight:bold;">${p.id_producto}</td><td style="text-align:center;">${imgH}</td><td style="font-weight:500;">${p.nombre_producto}</td><td style="font-size:13px;color:#666;" title="${p.descripcion_producto||""}">${desc}</td><td style="color:#8b4513;font-weight:bold;">$${Number(p.precio||0).toLocaleString("es-AR",{minimumFractionDigits:2,maximumFractionDigits:2})}</td><td style="text-align:center;"><span style="background:${stBg};color:${stCol};padding:2px 8px;border-radius:12px;font-size:12px;">${p.stock}</span></td><td>${obtenerNombreCategoria(p.id_categoria,p.nombre_categoria)}</td><td style="text-align:center;"><div style="display:flex;gap:6px;justify-content:center;align-items:center;"><button onclick="verDetalleProducto(${p.id_producto})" title="Ver detalle" style="background:#17a2b8;color:#fff;border:none;padding:6px 9px;border-radius:5px;cursor:pointer;"><i class="fas fa-eye"></i></button><button class="btn-icon btn-editar" onclick="editarProducto(${p.id_producto})" title="Editar"><i class="fas fa-edit"></i></button><button class="btn-icon btn-eliminar" onclick="eliminarProducto(${p.id_producto})" title="Eliminar"><i class="fas fa-trash"></i></button></div></td>`;tbody.appendChild(tr);});let pg=document.getElementById("productos-paginacion");if(!pg){pg=document.createElement("div");pg.id="productos-paginacion";tabla.parentNode.appendChild(pg);}pg.style.cssText="display:flex;justify-content:space-between;align-items:center;padding:12px 4px;flex-wrap:wrap;gap:8px;";pg.innerHTML=`<span style="font-size:13px;color:#666;">Mostrando ${start+1}-${Math.min(start+porPag,productos.length)} de ${productos.length} productos</span><div style="display:flex;gap:6px;align-items:center;"><button ${paginaProductos<=1?"disabled":""} onclick="cargarProductosTabla(productosData,${paginaProductos-1})" style="padding:5px 10px;border:1px solid #ddd;background:#fff;border-radius:5px;cursor:pointer;">Anterior</button><span style="font-size:13px;font-weight:600;">Página ${paginaProductos} de ${totPag}</span><button ${paginaProductos>=totPag?"disabled":""} onclick="cargarProductosTabla(productosData,${paginaProductos+1})" style="padding:5px 10px;border:1px solid #ddd;background:#fff;border-radius:5px;cursor:pointer;">Siguiente</button></div>`;if(typeof actualizarBotonEliminarMultiples==="function")actualizarBotonEliminarMultiples();}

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
      if (tipo === "usuarios") datos = window.usuariosCache;
      if (tipo === "pedidos") datos = pedidosCache;
      if (tipo === "proveedores") { (window.proveedoresCache || []).forEach((p) => { const d = parsearNotasProv(p); const pillsMat = d.materiales.split(",").map(m => "<span style=display:inline-block;background:#fff3e0;color:#c85a17;border:1px solid #ffd8b8;padding:2px 8px;border-radius:12px;font-size:11px;font-weight:600;margin:2px>" + m.trim() + "</span>").join(""); datos.push({ ID: p.id_proveedor, Proveedor: p.nombre_proveedor, Contacto: p.contacto_nombre || "", Email: p.contacto_email || "", Telefono: p.contacto_telefono || "", Direccion: p.direccion || "", Materiales: d.materiales, Calificacion: d.calificacion, Observaciones: d.observaciones }); }); }
  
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
  window.usuariosCache = []

  function cargarUsuarios() {
    fetch(API_URL + "/usuarios", { headers: getAuthHeader() })
      .then((r) => {
        if (r.status===401||r.status===403){alert("Sesión expirada o sin permisos. Inicia sesión nuevamente.");localStorage.clear();window.location.href="mi-cuenta.html";return;}if (!r.ok) throw new Error("Error al cargar usuarios")
        return r.json()
      })
      .then((data) => {
        const usuarios = Array.isArray(data) ? data : data.usuarios || []
        window.usuariosCache = usuarios; window.window.usuariosCache = usuarios;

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

        paginaUsuarios=1;renderUsuariosVista(usuarios);aplicarVistaUsuariosGuardada();}).catch((error) => {
        console.error("Error cargando usuarios:", error)
      })
  }

  window.editarUsuario=(id)=>{const u=window.usuariosCache.find(x=>x.id_usuario===id);if(!u)return;const f=document.getElementById("formulario-usuario");f.dataset.editId=id;document.getElementById("nombre_usuario").value=u.nombre_usuario;document.getElementById("email_usuario").value=u.email_usuario;const p=document.getElementById("password_usuario");p.value="";p.removeAttribute("required");p.placeholder="Dejar vacio para mantener";document.getElementById("rol_usuario").value=u.rol;const t=document.getElementById("titulo-form-usuario");if(t)t.textContent="Editar Usuario #"+id;const b=document.getElementById("formulario-usuario-container");if(b)b.style.display="block";b.scrollIntoView({behavior:"smooth",block:"start"});};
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
var pedidosCache = pedidosCache || [];
window.irDesdeDashboard=(sec,modo)=>{const btn=document.querySelector(".nav-btn[data-section=\""+sec+"\"]");if(btn)btn.click();setTimeout(()=>{if(sec==="pedidos"){if(modo==="activos"){const tieneProc=pedidosCache.some(p=>p.estado_pedido==="en_proceso");const est=tieneProc?"en_proceso":"pendiente";setFiltroPedido(est,document.querySelector(".filtro-ped-btn[data-est=\""+est+"\"]"));}else if(typeof limpiarFiltrosPedidos==="function"){limpiarFiltrosPedidos();}}if(sec==="productos"&&modo==="stock_bajo"){document.querySelectorAll("#productos .producto-card, #productos .card-producto, #cards-productos > div").forEach(c=>{const m=c.textContent.match(/Stock:\s*(\d+)/i);if(m)c.style.display=parseInt(m[1],10)<=10?"":"none";});document.querySelectorAll("#lista-productos tbody tr").forEach(r=>{const m=r.textContent.match(/\b(\d+)\s*(?:u\.|unid|disp)?/i);const tds=r.querySelectorAll("td");let b=false;tds.forEach((td,i)=>{if(i>=3&&i<=6){const n=parseInt(td.textContent.trim(),10);if(!isNaN(n)&&n<=10&&td.textContent.trim().length<=4)b=true;}});r.style.display=b?"":"none";});}},250);};
var vistaCardsPedidos=localStorage.getItem('vistaPedidos')==='cards';
window.aplicarVistaPedidos=()=>{const b=document.getElementById("btn-vista-pedidos");if(b)b.innerHTML=vistaCardsPedidos?"<i class=\x27fas fa-table\x27></i> Vista Tabla":"<i class=\x27fas fa-th-large\x27></i> Vista Cards";const l=document.getElementById("lista-pedidos");const c=document.getElementById("cards-pedidos");if(l)l.style.display=vistaCardsPedidos?"none":"block";if(c)c.style.display=vistaCardsPedidos?"grid":"none";};
window.toggleVistaPedidos=()=>{vistaCardsPedidos=!vistaCardsPedidos;localStorage.setItem('vistaPedidos',vistaCardsPedidos?'cards':'tabla');aplicarVistaPedidos();};

const fmtPesos=(n)=>"$ "+Number(n||0).toLocaleString("es-AR",{minimumFractionDigits:2,maximumFractionDigits:2});

window.verDetallePedido=(id)=>{const p=pedidosCache.find(x=>x.id_pedido===id);if(!p)return;let m={};try{m=JSON.parse(p.notas||"{}");}catch{m={detalle:p.notas};}const old=document.getElementById("modal-detalle-pedido");if(old)old.remove();const d=document.createElement("div");d.id="modal-detalle-pedido";d.style.cssText="position:fixed;inset:0;background:rgba(0,0,0,0.55);display:flex;align-items:center;justify-content:center;z-index:9999;padding:16px;";d.innerHTML="<div style=\"background:#fff;border-radius:12px;max-width:500px;width:100%;overflow:hidden;box-shadow:0 15px 35px rgba(0,0,0,0.25);\"><div style=\"background:linear-gradient(90deg,#c85a17 0%,#e07a35 100%);color:#fff;padding:16px 20px;display:flex;justify-content:space-between;align-items:center;\"><h3 style=\"margin:0;font-size:1.15em;\"><i class=\"fas fa-clipboard-list\"></i> Pedido N.º "+p.id_pedido+"</h3><span style=\"background:rgba(255,255,255,0.22);padding:4px 10px;border-radius:12px;font-size:0.8em;text-transform:uppercase;font-weight:bold;\">"+p.estado_pedido.replace("_"," ")+"</span></div><div style=\"padding:20px;\"><div style=\"display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px;font-size:0.92em;\"><div><small style=\"color:#777;\">Cliente</small><br><strong>"+(m.cliente||p.cliente_nombre||"Cliente")+"</strong></div><div><small style=\"color:#777;\">Empleado(s)</small><br><strong>"+(m.empleados||"-")+"</strong></div><div><small style=\"color:#777;\">Fecha Inicio</small><br><strong>"+(m.inicio||"-")+"</strong></div><div><small style=\"color:#777;\">Entrega Estimada</small><br><strong>"+(p.fecha_entrega?p.fecha_entrega.split("T")[0]:"-")+"</strong></div></div><div style=\"background:#f8f9fa;padding:10px 12px;border-radius:8px;margin-bottom:12px;font-size:0.9em;\"><p style=\"margin:0 0 6px;\"><i class=\"fas fa-hammer\" style=\"color:#d47028;\"></i> <b>Trabajo:</b> "+(m.detalle||"Sin detalle")+"</p><p style=\"margin:0;\"><i class=\"fas fa-map-marker-alt\" style=\"color:#d47028;\"></i> <b>Envío:</b> "+(p.direccion_envio?"<a href=\\\"https://google.com"+encodeURIComponent(p.direccion_envio)+"\\\" target=\\\"_blank\\\" style=\\\"color:#d47028;text-decoration:underline;\\\">"+p.direccion_envio+" <i class=\\\"fas fa-external-link-alt\\\" style=\\\"font-size:0.8em;\\\"></i></a>":"-")+"</p></div><div style=\"display:grid;grid-template-columns:repeat(3,1fr);gap:8px;background:#fff8f3;border:1px solid #f3d5be;padding:10px;border-radius:8px;text-align:center;font-size:0.88em;\"><div><small>Total</small><br><strong>"+fmtPesos(p.total)+"</strong></div><div><small>Seña</small><br><strong style=\"color:#28a745;\">"+fmtPesos(m.sena)+"</strong></div><div><small>Saldo</small><br><strong style=\"color:#dc3545;\">"+fmtPesos(m.saldo)+"</strong></div></div><p style=\"margin:10px 0 0;font-size:0.85em;color:#555;\"><i class=\"fas fa-credit-card\"></i> <b>Método de pago:</b> "+(p.metodo_pago||"-")+"</p><div style=\"display:flex;gap:10px;justify-content:flex-end;margin-top:18px;\"><button class=\"boton-panel\" style=\"width:auto;padding:8px 16px;margin:0;\" onclick=\"document.getElementById('modal-detalle-pedido').remove();editarPedido("+p.id_pedido+")\"><i class=\"fas fa-edit\"></i> Editar</button><button class=\"boton-panel\" style=\"width:auto;padding:8px 16px;margin:0;background:#6c757d;\" onclick=\"document.getElementById('modal-detalle-pedido').remove()\">Cerrar</button></div></div></div>";document.body.appendChild(d);};
var pagPedido=1;
window.cambiarPagPedido=(d)=>{pagPedido+=d;renderizarPedidos();};
window.pintarCajaPedidos=(list)=>{const box=document.getElementById("pedidos-resumen-caja");if(!box)return;let tot=0,sen=0;list.forEach(p=>{tot+=Number(p.total||0);try{const m=JSON.parse(p.notas||"{}");sen+=Number(m.sena||0);}catch{}});box.innerHTML="<div class=\"panel-form\" style=\"padding:14px;text-align:center;margin:0;border-left:4px solid #d47028;\"><small>Total Filtrado</small><div style=\"font-size:1.25em;font-weight:bold;\">"+fmtPesos(tot)+"</div></div><div class=\"panel-form\" style=\"padding:14px;text-align:center;margin:0;border-left:4px solid #28a745;\"><small>Señas Cobradas</small><div style=\"font-size:1.25em;font-weight:bold;color:#28a745;\">"+fmtPesos(sen)+"</div></div><div class=\"panel-form\" style=\"padding:14px;text-align:center;margin:0;border-left:4px solid #dc3545;\"><small>Saldo por Cobrar</small><div style=\"font-size:1.25em;font-weight:bold;color:#dc3545;\">"+fmtPesos(Math.max(0,tot-sen))+"</div></div>";};
function cargarPedidos(){fetch(API_URL+"/pedidos",{headers:getAuthHeader()}).then(r=>r.json()).then(d=>{pedidosCache=Array.isArray(d)?d:d.pedidos||[];if(typeof actualizarDashboardResumen==="function")actualizarDashboardResumen();const c=document.querySelector(".dashboard-card:nth-child(3) .count");if(c)c.textContent=pedidosCache.length;renderizarPedidos();});}
window.setFiltroPedido=(est,btn)=>{document.getElementById("filtro-estado-pedido").value=est;document.querySelectorAll(".filtro-ped-btn").forEach(b=>b.style.background="#adb5bd");if(btn)btn.style.background="";pagPedido=1;renderizarPedidos();};
window.limpiarFiltrosPedidos=()=>{document.getElementById("buscar-pedido").value="";setFiltroPedido("",document.querySelector(".filtro-ped-btn[data-est='']"));};
window.renderizarPedidos=()=>{const tb=document.querySelector("#lista-pedidos tbody");const cd=document.getElementById("cards-pedidos");if(!tb)return;const q=(document.getElementById("buscar-pedido")?.value||"").toLowerCase();const est=document.getElementById("filtro-estado-pedido")?.value||"";const all=pedidosCache.filter(p=>{let m={};try{m=JSON.parse(p.notas||"{}");}catch{m={detalle:p.notas};}const txt=((m.cliente||p.cliente_nombre||"")+" "+(m.detalle||"")).toLowerCase();return(!q||txt.includes(q))&&(!est||p.estado_pedido===est);});pintarCajaPedidos(all);const totP=Math.max(1,Math.ceil(all.length/10));if(pagPedido>totP)pagPedido=totP;const list=all.slice((pagPedido-1)*10,pagPedido*10);const cols={pendiente:"#fff3cd",en_proceso:"#cfe2ff",completado:"#d1e7dd",cancelado:"#f8d7da"};const hoy=new Date(),lim=new Date(hoy.getTime()+172800000).toISOString().split("T")[0],hoyS=hoy.toISOString().split("T")[0];tb.innerHTML=list.length?"":"<tr><td colspan=\"9\" style=\"text-align:center;\">No hay pedidos</td></tr>";if(cd)cd.innerHTML=list.length?"":"<p style=\"text-align:center;grid-column:1/-1;\">No hay pedidos</p>";list.forEach(p=>{let m={};try{m=JSON.parse(p.notas||"{}");}catch{m={detalle:p.notas};}const ent=p.fecha_entrega?p.fecha_entrega.split("T")[0]:"";const act=p.estado_pedido!=="completado"&&p.estado_pedido!=="cancelado";const venc=ent&&ent<hoyS&&act;const prox=ent&&ent>=hoyS&&ent<=lim&&act;const av=venc?" <span title=\"Fecha vencida\" style=\"color:#dc3545;font-weight:bold;\">⚠️ Vencido</span>":prox?" <span title=\"Entrega próxima (48h)\" style=\"color:#e67e22;font-weight:bold;\">⏳ Pronto</span>":"";const bg=cols[p.estado_pedido]||"#fff";const tr=document.createElement("tr");tr.innerHTML="<td><input type=\"checkbox\" class=\"chk-pedido\" value=\""+p.id_pedido+"\" onchange=\"actualizarSelPedidos()\"></td><td><a href=\"#\" onclick=\"event.preventDefault();verDetallePedido("+p.id_pedido+")\" style=\"font-weight:bold;color:#d47028;\">#"+p.id_pedido+"</a></td><td><strong>"+(m.cliente||p.cliente_nombre||"Cliente")+"</strong><br><small>"+(m.detalle||"")+"</small></td><td>"+(m.empleados||"-")+"</td><td>Ini: "+(m.inicio||"-")+"<br>Ent: "+(ent||"-")+av+"</td><td>"+(p.metodo_pago||"-")+"<br><small>Seña: "+fmtPesos(m.sena)+" | Saldo: "+fmtPesos(m.saldo)+"</small></td><td><select style=\"background:"+bg+";font-weight:600;border-radius:6px;padding:4px;\" onchange=\"cambiarEstadoPedido("+p.id_pedido+",this.value)\"><option value=\"pendiente\""+(p.estado_pedido==="pendiente"?" selected":"")+">Pendiente</option><option value=\"en_proceso\""+(p.estado_pedido==="en_proceso"?" selected":"")+">En Proceso</option><option value=\"completado\""+(p.estado_pedido==="completado"?" selected":"")+">Completado</option><option value=\"cancelado\""+(p.estado_pedido==="cancelado"?" selected":"")+">Cancelado</option></select></td><td><strong>"+fmtPesos(p.total)+"</strong></td><td><div style=\"display:flex;gap:6px;justify-content:center;\"><button class=\"btn-icon btn-editar\" style=\"background:#17a2b8;\" onclick=\"verDetallePedido("+p.id_pedido+")\" title=\"Ver\"><i class=\"fas fa-eye\"></i></button><button class=\"btn-icon btn-editar\" onclick=\"editarPedido("+p.id_pedido+")\" title=\"Editar\"><i class=\"fas fa-edit\"></i></button><button class=\"btn-icon btn-eliminar\" onclick=\"eliminarPedido("+p.id_pedido+")\" title=\"Eliminar\"><i class=\"fas fa-trash\"></i></button></div></td>";tb.appendChild(tr);if(cd){const pct=p.estado_pedido==="completado"?100:(p.total>0?Math.min(100,Math.round((Number(m.sena||0)/Number(p.total))*100)):0);const c=document.createElement('div');c.style.cssText='background:#fff;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;text-align:left;box-shadow:0 4px 14px rgba(0,0,0,0.06);display:flex;flex-direction:column;justify-content:space-between;';c.innerHTML=`<div><div style="background:#fff6ee;border-bottom:1px solid #f3d5be;padding:12px 15px;display:flex;justify-content:space-between;align-items:center;"><strong style="color:#c85a17;font-size:1rem;">N.º ${p.id_pedido} · ${m.cliente||p.cliente_nombre||"Cliente"}</strong><span style="background:${bg};color:#222;padding:4px 10px;border-radius:20px;font-size:0.74rem;font-weight:700;text-transform:uppercase;">${p.estado_pedido.replace("_"," ")}</span></div><div style="padding:14px 15px;"><p style="margin:0 0 8px;font-size:0.92rem;color:#222;font-weight:500;"><i class="fas fa-hammer" style="color:#c85a17;width:18px;"></i> ${m.detalle||"Sin detalle"}</p><p style="margin:4px 0;font-size:0.84rem;color:#555;"><i class="fas fa-user-cog" style="width:18px;"></i> ${m.empleados||"-"}</p><p style="margin:4px 0 10px;font-size:0.84rem;color:#555;"><i class="fas fa-calendar-alt" style="width:18px;"></i> Entrega: ${ent||"-"} ${av}</p><div style="background:#f9fafb;border:1px solid #eee;border-radius:8px;padding:10px;"><div style="display:flex;justify-content:space-between;font-size:0.85rem;margin-bottom:6px;"><span>Total: <b>${fmtPesos(p.total)}</b></span><span style="color:#dc3545;">Saldo: <b>${fmtPesos(m.saldo)}</b></span></div><div style="height:6px;background:#e5e7eb;border-radius:4px;overflow:hidden;"><div style="width:${pct}%;height:100%;background:#28a745;"></div></div><small style="color:#666;font-size:0.75rem;">Pagado: ${pct}% (${fmtPesos(m.sena)})</small></div></div></div><div style="padding:0 15px 14px;display:flex;gap:8px;"><button type="button" style="flex:1;background:#17a2b8;color:#fff;border:none;border-radius:6px;padding:8px;font-size:0.85rem;font-weight:600;cursor:pointer;" onclick="verDetallePedido(${p.id_pedido})"><i class="fas fa-eye"></i> Ver</button><button type="button" style="flex:1;background:#007bff;color:#fff;border:none;border-radius:6px;padding:8px;font-size:0.85rem;font-weight:600;cursor:pointer;" onclick="editarPedido(${p.id_pedido})"><i class="fas fa-edit"></i> Editar</button><button type="button" style="width:40px;background:#dc3545;color:#fff;border:none;border-radius:6px;padding:8px;font-size:0.85rem;cursor:pointer;" onclick="eliminarPedido(${p.id_pedido})" title="Eliminar"><i class="fas fa-trash"></i></button></div>`;cd.appendChild(c);}});let pg=document.getElementById("pag-pedidos-bar");if(!pg){pg=document.createElement("div");pg.id="pag-pedidos-bar";pg.style.cssText="display:flex;justify-content:center;align-items:center;gap:12px;margin-top:14px;";document.getElementById("lista-pedidos").after(pg);}pg.innerHTML="<button type=\"button\" class=\"boton-panel\" style=\"width:auto;padding:6px 14px;margin:0;\" "+(pagPedido<=1?"disabled":"")+" onclick=\"cambiarPagPedido(-1)\">Anterior</button><span>Página <b>"+pagPedido+"</b> de <b>"+totP+"</b> ("+all.length+" pedidos)</span><button type=\"button\" class=\"boton-panel\" style=\"width:auto;padding:6px 14px;margin:0;\" "+(pagPedido>=totP?"disabled":"")+" onclick=\"cambiarPagPedido(1)\">Siguiente</button>";actualizarSelPedidos();if(typeof aplicarVistaPedidos==='function')aplicarVistaPedidos();};
window.editarPedido=(id)=>{const p=pedidosCache.find(x=>x.id_pedido===id);if(!p)return;let m={};try{m=JSON.parse(p.notas||"{}");}catch{m={detalle:p.notas};}document.getElementById("pedido_id_edit").value=p.id_pedido;document.getElementById("nombre_cliente_pedido").value=m.cliente||p.cliente_nombre||"";document.getElementById("empleados_pedido").value=m.empleados||"";document.getElementById("fecha_inicio_pedido").value=m.inicio||"";document.getElementById("fecha_entrega_pedido").value=p.fecha_entrega?p.fecha_entrega.split("T")[0]:"";document.getElementById("estado_pedido").value=p.estado_pedido||"pendiente";document.getElementById("total_pedido").value=p.total||0;document.getElementById("sena_pedido").value=m.sena||0;calcularSaldoPedido();document.getElementById("direccion_envio").value=p.direccion_envio||"";document.getElementById("notas_pedido").value=m.detalle||"";const pagos=(p.metodo_pago||"").split(",").map(s=>s.trim());document.querySelectorAll("#metodos-pago-checks input").forEach(c=>c.checked=pagos.includes(c.value));document.getElementById("btn-submit-pedido").textContent="Actualizar Pedido";const box=document.getElementById("formulario-pedido-container");box.style.display="block";box.scrollIntoView({behavior:"smooth"});cargarSugerenciasPedido();};
window.cambiarEstadoPedido=async(id,est)=>{const p=pedidosCache.find(x=>x.id_pedido===id);if(!p)return;await fetch(API_URL+"/pedidos/"+id,{method:"PUT",headers:getAuthHeader(),body:JSON.stringify({...p,estado_pedido:est,fecha_entrega:p.fecha_entrega?p.fecha_entrega.split("T")[0]:null})});cargarPedidos();};
window.eliminarPedido=async(id)=>{if(!confirm("¿Eliminar pedido #"+id+"?"))return;await fetch(API_URL+"/pedidos/"+id,{method:"DELETE",headers:getAuthHeader()});cargarPedidos();};
window.toggleTodosPedidos=(el)=>{document.querySelectorAll(".chk-pedido").forEach(c=>c.checked=el.checked);actualizarSelPedidos();};
window.actualizarSelPedidos=()=>{const sel=[...document.querySelectorAll(".chk-pedido:checked")];const bar=document.getElementById("acciones-multiples-pedidos");if(bar)bar.style.display=sel.length?"flex":"none";const cnt=document.getElementById("count-sel-pedidos");if(cnt)cnt.textContent=sel.length;};
window.deseleccionarTodosPedidos=()=>{const all=document.getElementById("check-all-pedidos");if(all)all.checked=false;toggleTodosPedidos({checked:false});};
window.eliminarPedidosSeleccionados=async()=>{const ids=[...document.querySelectorAll(".chk-pedido:checked")].map(c=>c.value);if(!ids.length||!confirm("¿Eliminar "+ids.length+" pedidos?"))return;for(const id of ids)await fetch(API_URL+"/pedidos/"+id,{method:"DELETE",headers:getAuthHeader()});cargarPedidos();};

// ========== GESTIÓN DE PROVEEDORES ==========
  window.proveedoresCache = [];
  let filtroCalifProv = ""; let paginaProv = 1; const POR_PAG_PROV = 10;
  const etiquetasCalif = { 1: "Malo", 2: "Regular", 3: "Bueno", 4: "Muy Bueno", 5: "Excelente" };
  window.setEstrellasProv = (v) => {
    const val = Number(v) || 5;
    const inp = document.getElementById("calificacion_proveedor");
    if (inp) inp.value = val;
    document.querySelectorAll("#estrellas-prov span").forEach((s) => { s.style.color = Number(s.dataset.val) <= val ? "#ffc107" : "#ddd"; });
    const txt = document.getElementById("texto-calif-prov");
    if (txt) txt.textContent = etiquetasCalif[val] + " (" + val + "/5)";
  };
  function parsearNotasProv(p) {
    const n = p.notas || "";
    const mat = n.match(/Materiales:\s*([^|]+)/)?.[1]?.trim() || p.tipo_material || "-";
    const rawCal = n.match(/\|\s*([^|-]+)/)?.[1]?.trim() || "Excelente";
    const num = Number(rawCal) || Object.keys(etiquetasCalif).find((k) => etiquetasCalif[k].toLowerCase() === rawCal.toLowerCase()) || 5;
    let obs = n.includes(" - ") ? n.split(" - ").slice(1).join(" - ").trim() : "";
    if (obs.startsWith("Materiales:")) obs = obs.includes(" - ") ? obs.split(" - ").slice(1).join(" - ").trim() : "";
    return { materiales: mat, calificacion: etiquetasCalif[num], numCalif: Number(num), observaciones: obs };
  }
  function cargarProveedores() {
    fetch(API_URL + "/proveedores", { headers: getAuthHeader() })
      .then((r) => r.json())
      .then((data) => {
        const lista = Array.isArray(data) ? data : data.proveedores || [];
        window.proveedoresCache = lista;
        const cnt = document.querySelector(".dashboard-card:nth-child(4) .count");
        if (cnt) cnt.textContent = lista.length;
        renderizarProveedores();
      });
  }
  function renderizarProveedores() {
    const q = (document.getElementById("buscar-proveedor")?.value || "").toLowerCase();
    const filtrados = window.proveedoresCache.filter((p) => {
      const d = parsearNotasProv(p);
      const okQ = !q || [p.nombre_proveedor, p.contacto_nombre, d.materiales, d.observaciones].join(" ").toLowerCase().includes(q);
      const mSel = document.getElementById("filtro-mat-prov")?.value || ""; const okM = !mSel || d.materiales.toLowerCase().includes(mSel.toLowerCase()); const okC = !filtroCalifProv || d.calificacion === filtroCalifProv;
      return okQ && okC && okM;
    });
    const tbody = document.querySelector("#lista-proveedores tbody");
    const cards = document.getElementById("proveedores-cards");
    if (tbody) tbody.innerHTML = filtrados.length ? "" : '<tr><td colspan="9" style="text-align:center;">Sin proveedores</td></tr>';
    if (cards) cards.innerHTML = "";
    const totalPags = Math.max(1, Math.ceil(filtrados.length / POR_PAG_PROV)); if (paginaProv > totalPags) paginaProv = totalPags; const sliceProv = filtrados.slice((paginaProv - 1) * POR_PAG_PROV, paginaProv * POR_PAG_PROV); renderPaginacionProv(filtrados.length, totalPags); sliceProv.forEach((p) => {
      const d = parsearNotasProv(p);
      const pillsMat=(d.materiales||"-").split(",").map(m=>"<span style=display:inline-block;background:#fff3e0;color:#c85a17;border:1px solid #ffd8b8;padding:2px 8px;border-radius:12px;font-size:11px;font-weight:600;margin:2px>"+m.trim()+"</span>").join("");
      if (tbody) {
        const tr = document.createElement("tr");
        tr.innerHTML = `<td style="text-align:center;"><input type="checkbox" class="prov-chk" value="${p.id_proveedor}" onchange="actualizarSelProv()"></td><td>${p.id_proveedor}</td><td ondblclick="edicionRapidaProv(${p.id_proveedor},'nombre_proveedor',this)"><strong>${p.nombre_proveedor}</strong><br><small>${p.contacto_nombre || "-"}</small></td><td>${p.contacto_email || "-"}</td><td ondblclick="edicionRapidaProv(${p.id_proveedor},'contacto_telefono',this)">${p.contacto_telefono || "-"}</td><td>${pillsMat}</td><td><span style="color:#ffc107;font-size:15px;">${"★".repeat(d.numCalif)}</span><span style="color:#ddd;font-size:15px;">${"★".repeat(5-d.numCalif)}</span><br><small>${d.calificacion}</small></td><td>${d.observaciones || "-"}</td><td><div style="display:flex;gap:6px;justify-content:center;align-items:center;"><button class="btn-icon" style="background:#17a2b8;color:#fff;" title="Ver detalle" onclick="verDetalleProveedor(${p.id_proveedor})"><i class="fas fa-eye"></i></button><button class="btn-icon btn-editar" title="Editar" onclick="editarProveedor(${p.id_proveedor})"><i class="fas fa-edit"></i></button><button class="btn-icon btn-eliminar" title="Eliminar" onclick="eliminarProveedor(${p.id_proveedor})"><i class="fas fa-trash"></i></button></div></td>`;
        tbody.appendChild(tr);
      }
      if (cards) cards.innerHTML += renderCardProv(p, d);
    });
    actualizarSelProv();
  }
  window.renderCardProv=(p,d)=>renderCardProvV3(p,d);
  window.renderCardProvV3Body=(p,d,tel,tags)=>`<div style="padding:14px 16px;font-size:13px;color:#444;line-height:1.7;flex:1;text-align:left;"><div style="margin-bottom:4px;"><i class="fab fa-whatsapp" style="width:18px;color:#25d366;"></i> <a href="https://wa.me{tel}" target="_blank" style="color:#128c7e;font-weight:600;text-decoration:none;">${p.contacto_telefono||"-"}</a></div><div style="margin-bottom:8px;"><i class="fas fa-envelope" style="width:18px;color:#888;"></i> ${p.contacto_email||"-"}</div><div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;">${tags}</div>${d.observaciones?`<div style="margin-top:10px;padding:8px 10px;background:#f8f9fa;border-left:3px solid #c85a17;border-radius:4px;font-size:12px;color:#555;text-align:left;">${d.observaciones}</div>`:""}</div><div style="display:flex;gap:8px;padding:12px 16px;background:#fafafa;border-top:1px solid #f0f0f0;"><button class="btn-icon" style="flex:1;background:#17a2b8;color:#fff;padding:7px;border-radius:6px;justify-content:center;" onclick="verDetalleProveedor(${p.id_proveedor})"><i class="fas fa-eye"></i> Ver</button><button class="btn-editar" style="flex:1;padding:7px;border-radius:6px;justify-content:center;" onclick="editarProveedor(${p.id_proveedor})"><i class="fas fa-edit"></i> Editar</button><button class="btn-eliminar" style="width:38px;padding:7px;border-radius:6px;justify-content:center;" onclick="eliminarProveedor(${p.id_proveedor})"><i class="fas fa-trash"></i></button></div>`;
  window.renderCardProvV3=(p,d)=>{const tel=(p.contacto_telefono||"").replace(/\D/g,""),tags=(d.materiales||"-").split(",").map(m=>`<span style="background:#fff3e0;color:#c85a17;border:1px solid #ffd8b8;padding:2px 9px;border-radius:12px;font-size:11px;font-weight:600;">${m.trim()}</span>`).join("");return `<div style="background:#fff;border:1px solid #eadcd2;border-top:4px solid #c85a17;border-radius:12px;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.06);display:flex;flex-direction:column;justify-content:space-between;text-align:left;"><div style="background:#fff6ee;padding:14px 16px;border-bottom:1px solid #f0e2d8;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;"><div style="text-align:left;"><h4 style="margin:0;color:#222;font-size:16px;">${p.nombre_proveedor}</h4><small style="color:#777;">#${p.id_proveedor} · ${p.contacto_nombre||"-"}</small></div><span style="color:#ffc107;font-size:14px;white-space:nowrap;">${"★".repeat(d.numCalif)}</span></div>${renderCardProvV3Body(p,d,tel,tags)}</div>`;};
  window.verDetalleProveedor=(id)=>{const p=window.proveedoresCache.find(x=>x.id_proveedor===id);if(!p)return;const d=parsearNotasProv(p),tel=(p.contacto_telefono||"").replace(/\D/g,""),maps="https://google.com"+encodeURIComponent(p.direccion||"");const m=document.getElementById("modal-detalle-proveedor"),b=document.getElementById("modal-detalle-prov-body");b.innerHTML="<div style=display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #c85a17;padding-bottom:10px;margin-bottom:14px><h3 style=margin:0;color:#c85a17>"+p.nombre_proveedor+"</h3><button onclick=cerrarModalProv() style=background:none;border:none;font-size:22px;cursor:pointer>&times;</button></div><p><strong>Contacto:</strong> "+(p.contacto_nombre||"-")+"</p><p><strong>Email:</strong> <a href=mailto:"+(p.contacto_email||"")+">"+(p.contacto_email||"-")+"</a></p><p><strong>Teléfono:</strong> <a href=https://wa.me"+tel+" target=_blank style=color:#128c7e;font-weight:600>"+(p.contacto_telefono||"-")+" (WhatsApp)</a></p><p><strong>Dirección:</strong> "+(p.direccion?"<a href="+maps+" target=_blank style=color:#0d6efd>"+p.direccion+" ↗</a>":"-")+"</p><p><strong>Materiales:</strong> "+d.materiales+"</p><p><strong>Calificación:</strong> <span style=color:#ffc107>"+"★".repeat(d.numCalif)+"</span> ("+d.calificacion+")</p><p><strong>Observaciones:</strong> "+(d.observaciones||"Sin observaciones")+"</p><div style=display:flex;gap:10px;margin-top:18px><button class=btn-editar style=flex:1 onclick=cerrarModalProv();editarProveedor("+id+")>Editar</button><button class=boton-panel style=flex:1;background:#6c757d onclick=cerrarModalProv()>Cerrar</button></div>";m.style.display="flex";};window.cerrarModalProv=()=>{document.getElementById("modal-detalle-proveedor").style.display="none";};window.irPagProv=(n)=>{paginaProv=n;renderizarProveedores();};function renderPaginacionProv(tot,pags){const el=document.getElementById("paginacion-proveedores");if(!el)return;el.innerHTML="<span style=font-size:13px;color:#666>Página "+paginaProv+" de "+pags+" ("+tot+" proveedores)</span><div style=display:flex;gap:6px><button class=boton-panel style=padding:5px 12px;background:"+(paginaProv>1?"#ff4500":"#ccc")+" "+(paginaProv>1?"onclick=irPagProv("+(paginaProv-1)+")":"disabled")+">Anterior</button><button class=boton-panel style=padding:5px 12px;background:"+(paginaProv<pags?"#ff4500":"#ccc")+" "+(paginaProv<pags?"onclick=irPagProv("+(paginaProv+1)+")":"disabled")+">Siguiente</button></div>";}window.editarProveedor = (id) => {
    const p = window.proveedoresCache.find((x) => x.id_proveedor === id);
    if (!p) return;
    const d = parsearNotasProv(p);
    const form = document.getElementById("formulario-proveedor");
    form.dataset.editId = id;
    document.getElementById("nombre_proveedor").value = p.nombre_proveedor || "";
    document.getElementById("contacto_nombre").value = p.contacto_nombre || "";
    document.getElementById("email_proveedor").value = p.contacto_email || "";
    document.getElementById("telefono_proveedor").value = p.contacto_telefono || "";
    document.getElementById("direccion_proveedor").value = p.direccion || "";
    document.getElementById("notas_proveedor").value = d.observaciones || "";
    setEstrellasProv(d.numCalif);
    const mats = d.materiales.split(",").map((s) => s.trim().toLowerCase());
    document.querySelectorAll("#materiales-checkboxes input").forEach((cb) => { cb.checked = mats.includes(cb.value.toLowerCase()); });
    document.getElementById("titulo-form-proveedor").textContent = "Editar Proveedor #" + id;
    document.getElementById("btn-submit-proveedor").innerHTML = '<i class="fas fa-save"></i> Actualizar Proveedor';
    const box = document.getElementById("form-proveedor-box");
    box.style.display = "block";
    box.scrollIntoView({ behavior: "smooth" });
  };
  function guardarProveedor(e) {
    e.preventDefault();
    const form = e.target;
    const editId = form.dataset.editId;
    const mats = Array.from(document.querySelectorAll("#materiales-checkboxes input:checked")).map((c) => c.value);
    if (!mats.length) return alert("Selecciona al menos un material");
    const permitidos = ["madera", "metal", "vidrio", "textil"];
    const tipoEnum = mats.length === 1 && permitidos.includes(mats[0].toLowerCase()) ? mats[0].toLowerCase() : "otro";
    const cal = etiquetasCalif[Number(document.getElementById("calificacion_proveedor").value) || 5];
    const obs = document.getElementById("notas_proveedor").value.trim();
    const body = { nombre_proveedor: document.getElementById("nombre_proveedor").value.trim(), contacto_nombre: document.getElementById("contacto_nombre").value.trim(), contacto_email: document.getElementById("email_proveedor").value.trim(), contacto_telefono: document.getElementById("telefono_proveedor").value.trim(), direccion: document.getElementById("direccion_proveedor").value.trim(), tipo_material: tipoEnum, notas: "Materiales: " + mats.join(", ") + " | " + cal + (obs ? " - " + obs : "") };
    fetch(API_URL + "/proveedores" + (editId ? "/" + editId : ""), { method: editId ? "PUT" : "POST", headers: getAuthHeader(), body: JSON.stringify(body) })
      .then(async (r) => { const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || "Error al guardar"); })
      .then(() => { alert(editId ? "✅ Proveedor actualizado" : "✅ Proveedor agregado"); form.reset(); delete form.dataset.editId; document.getElementById("form-proveedor-box").style.display = "none"; cargarProveedores(); })
      .catch((err) => alert("❌ " + err.message));
  }
  window.eliminarProveedor = (id) => { if (!confirm("¿Eliminar proveedor?")) return; fetch(API_URL + "/proveedores/" + id, { method: "DELETE", headers: getAuthHeader() }).then(() => cargarProveedores()); };
  window.edicionRapidaProv=(id,campo,td)=>{if(td.querySelector("input"))return;const p=window.proveedoresCache.find(x=>x.id_proveedor===id);if(!p)return;const orig=td.innerHTML,val=p[campo]||"";td.innerHTML=`<input type="text" value="${val}" style="width:100%;padding:4px;border:1px solid #ff6600;border-radius:4px;">`;const inp=td.querySelector("input");inp.focus();const save=()=>{const nv=inp.value.trim();if(!nv||nv===val){td.innerHTML=orig;return;}fetch(API_URL+"/proveedores/"+id,{method:"PUT",headers:getAuthHeader(),body:JSON.stringify({...p,[campo]:nv})}).then(()=>cargarProveedores());};inp.onblur=save;inp.onkeydown=e=>{if(e.key==="Enter")inp.blur();if(e.key==="Escape")td.innerHTML=orig;};};
  window.actualizarSelProv = () => { const chks = Array.from(document.querySelectorAll(".prov-chk:checked")); const box = document.getElementById("acciones-masivas-prov"); const btn = document.getElementById("btn-eliminar-masivo-prov"); if (box && btn) { box.style.display = chks.length ? "flex" : "none"; btn.textContent = "Eliminar (" + chks.length + ")"; } };
  document.querySelectorAll("#estrellas-prov span").forEach(s=>s.addEventListener("click",()=>setEstrellasProv(s.dataset.val)));["btn-nuevo-proveedor","btn-cancelar-proveedor"].forEach(id=>document.getElementById(id)?.addEventListener("click",()=>{document.getElementById("titulo-form-proveedor").textContent="Nuevo Proveedor";document.getElementById("btn-submit-proveedor").innerHTML='<i class="fas fa-save"></i> Guardar Proveedor';setEstrellasProv(5);}));document.getElementById("buscar-proveedor")?.addEventListener("input",()=>{paginaProv=1;renderizarProveedores();});document.getElementById("filtro-mat-prov")?.addEventListener("change",()=>{paginaProv=1;renderizarProveedores();});
  document.querySelectorAll(".btn-filtro-prov").forEach((b) => b.addEventListener("click", () => { filtroCalifProv = b.dataset.calif; document.querySelectorAll(".btn-filtro-prov").forEach((x) => x.style.background = x === b ? "#ff6600" : "#adb5bd"); renderizarProveedores(); }));
  document.getElementById("btn-limpiar-prov")?.addEventListener("click", () => { document.getElementById("buscar-proveedor").value = "";if(document.getElementById("filtro-mat-prov"))document.getElementById("filtro-mat-prov").value="";paginaProv=1; filtroCalifProv = ""; document.querySelectorAll(".btn-filtro-prov").forEach((x, i) => x.style.background = i === 0 ? "#ff6600" : "#adb5bd"); renderizarProveedores(); });
  document.getElementById("selectAllProveedores")?.addEventListener("change", (e) => { document.querySelectorAll(".prov-chk").forEach((c) => c.checked = e.target.checked); actualizarSelProv(); });
  document.getElementById("btn-cancelar-masivo-prov")?.addEventListener("click", () => { document.querySelectorAll(".prov-chk,#selectAllProveedores").forEach((c) => c.checked = false); actualizarSelProv(); });
  document.getElementById("btn-eliminar-masivo-prov")?.addEventListener("click", async () => { const ids = Array.from(document.querySelectorAll(".prov-chk:checked")).map((c) => c.value); if (!ids.length || !confirm("¿Eliminar " + ids.length + " proveedor(es)?")) return; await Promise.all(ids.map((id) => fetch(API_URL + "/proveedores/" + id, { method: "DELETE", headers: getAuthHeader() }))); cargarProveedores(); });
  function aplicarVistaProv(v){const c=document.getElementById("proveedores-cards"),t=document.getElementById("proveedores-tabla-wrap"),b=document.getElementById("btn-vista-proveedores");if(!c||!t||!b)return;const isC=v==="cards";c.style.display=isC?"grid":"none";t.style.display=isC?"none":"block";b.innerHTML=isC?'<i class="fas fa-table"></i> Vista Tabla':'<i class="fas fa-th-large"></i> Vista Cards';}aplicarVistaProv(localStorage.getItem("vistaProveedores")||"tabla");document.getElementById("btn-vista-proveedores")?.addEventListener("click",()=>{const next=(localStorage.getItem("vistaProveedores")||"tabla")==="cards"?"tabla":"cards";localStorage.setItem("vistaProveedores",next);aplicarVistaProv(next);});
  // ========== DASHBOARD DINÁMICO ==========
  function actualizarDashboardResumen(){let ing=0,sal=0;pedidosCache.forEach(p=>{ing+=parseFloat(p.total||0);try{const m=JSON.parse(p.notas||"{}");sal+=parseFloat(m.saldo||0);}catch{}});const ei=document.getElementById("dash-ingresos"),es=document.getElementById("dash-saldo"),eb=document.getElementById("dash-stock-bajo");if(ei)ei.textContent="$"+ing.toLocaleString("es-AR",{minimumFractionDigits:2});if(es)es.textContent="Por cobrar: $"+sal.toLocaleString("es-AR",{minimumFractionDigits:2});if(eb)eb.textContent=productosData.filter(x=>Number(x.stock)<=10).length;const ep=document.getElementById("dash-pendientes");if(ep)ep.textContent=pedidosCache.filter(p=>p.estado_pedido==="pendiente"||p.estado_pedido==="en_proceso").length;const pl=document.querySelector(".pending-list");if(pl){const pend=pedidosCache.filter(p=>p.estado_pedido==="pendiente"||p.estado_pedido==="en_proceso");pl.innerHTML=pend.length?pend.slice(0,5).map(p=>{let m={};try{m=JSON.parse(p.notas||"{}");}catch{}const nom=m.cliente||"Pedido #"+p.id_pedido;return `<li style="cursor:pointer;" onclick="document.querySelector([data-section=pedidos]).click()"><span class="pending-id">#${p.id_pedido}</span> <span class="pending-client">${nom}</span> <span class="pending-status">${p.estado_pedido}</span></li>`;}).join(""):`<li><span class="pending-text">No hay pedidos pendientes</span></li>`;}const al=document.querySelector(".activity-list");if(al){const it=[];pedidosCache.slice(0,2).forEach(p=>it.push(`<li style="cursor:pointer;" onclick="document.querySelector([data-section=pedidos]).click()"><span class="activity-time">Pedido</span> <span class="activity-text">#${p.id_pedido} (${p.estado_pedido}) - $${parseFloat(p.total||0).toFixed(2)}</span></li>`));productosData.filter(x=>Number(x.stock)<=10).slice(0,2).forEach(pr=>it.push(`<li style="cursor:pointer;" onclick="document.querySelector([data-section=productos]).click()"><span class="activity-time" style="background:#fff3cd;color:#856404;">Stock Bajo</span> <span class="activity-text">${pr.nombre_producto} (Quedan ${pr.stock})</span></li>`));window.usuariosCache.slice(-2).forEach(u=>it.push(`<li style="cursor:pointer;" onclick="document.querySelector([data-section=usuarios]).click()"><span class="activity-time">Usuario</span> <span class="activity-text">${u.nombre_usuario} (${u.rol})</span></li>`));if(it.length)al.innerHTML=it.slice(0,6).join("");}}

  // ========== INICIALIZACIÓN ==========

  function inicializarPanel() {
    const uActual = JSON.parse(localStorage.getItem("usuario") || "{}");
    const primerNombre = (uActual.nombre_usuario || "Admin").trim().split(" ")[0];
    const headerNombre = document.getElementById("nombre-usuario");
    const headerAvatar = document.getElementById("header-avatar");
    if (headerNombre) headerNombre.textContent = primerNombre; const btnHP=document.getElementById("btn-header-perfil"); if(btnHP) btnHP.onclick=()=>cambiarSeccion("mi-perfil");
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
        const secciones = ["usuarios", "productos", "pedidos", "proveedores", "pedidos", "productos", "pedidos", "mi-perfil"]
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
  if (emailEl) { const sp=emailEl.querySelector("span"); if(sp) sp.textContent=u.email_usuario||""; else emailEl.textContent=u.email_usuario||""; emailEl.href=u.email_usuario?"mailto:"+u.email_usuario:"#"; }
  if (rolEl) rolEl.textContent = `Rol: ${u.rol || "admin"}`; const bRol=document.getElementById("badge-rol-form"); if(bRol) bRol.textContent=(u.rol||"admin").toUpperCase();
  if (inNombre) inNombre.value = u.nombre_usuario || "";
  if (inEmail) inEmail.value = u.email_usuario || ""; const inTel=document.getElementById("editar-telefono"); if(inTel) inTel.value=u.telefono||""; const actualizarLinkWA=(tel)=>{const a=document.getElementById("link-whatsapp-admin"),s=document.getElementById("telefono-admin-txt");if(!a||!s)return;const num=(tel||"").replace(/\D/g,"");if(num){a.href="https://wa.me"+num;s.textContent=tel;a.style.display="inline-block";}else{a.style.display="none";}}; actualizarLinkWA(u.telefono);
  if (fotoEl) {
    fotoEl.src = u.foto_perfil || "./images/logo sin fondo.png";
    fotoEl.onerror = function () { this.src = "./images/logo sin fondo.png"; };
  }

  // 2. Cambiar foto de perfil (Cloudinary)
  const inputFoto = document.getElementById("nueva-foto");
  if (inputFoto) {
    inputFoto.addEventListener("change", () => {
      if (!inputFoto.files || !inputFoto.files[0]) return; const prevUrl=URL.createObjectURL(inputFoto.files[0]); if(fotoEl) fotoEl.src=prevUrl; const hAv=document.getElementById("header-avatar"); if(hAv) hAv.src=prevUrl;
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
      const email_usuario = inEmail.value.trim(); const telefono = document.getElementById("editar-telefono")?.value.trim() || "";

      fetch(`${API_URL}/usuarios/${u.id_usuario}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ nombre_usuario, email_usuario }),
      })
        .then((r) => r.json())
        .then(() => {
          u = { ...u, nombre_usuario, email_usuario, telefono }; actualizarLinkWA(telefono);
          localStorage.setItem("usuario", JSON.stringify(u));
          if (nombreEl) nombreEl.textContent = nombre_usuario;
          if (emailEl) { const sp=emailEl.querySelector("span"); if(sp) sp.textContent=email_usuario; else emailEl.textContent=email_usuario; emailEl.href="mailto:"+email_usuario; }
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
      { btnAbrir: "btn-nuevo-proveedor", btnCerrar: "btn-cancelar-proveedor", box: "form-proveedor-box", form: "formulario-proveedor" },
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


window.edicionRapidaProducto=(id,campo,td)=>{if(td.querySelector("input"))return;const val=td.innerText.trim().replace(/^\$/,"").replace(/,/g,"");const orig=td.innerText.trim();td.innerHTML=`<input type="text" value="${val}" style="width:100%;padding:4px;border:1px solid #ff6600;border-radius:4px;">`;const inp=td.querySelector("input");inp.focus();const guardar=()=>{const nv=inp.value.trim();if(!nv||nv===val){td.innerText=orig;return;}const fd=new FormData();fd.append(campo,nv);fetch(`${API_URL}/productos/${id}`,{method:"PUT",headers:getAuthHeader(),body:fd}).then(r=>r.ok?cargarProductos():alert("Error al actualizar"))};inp.onblur=guardar;inp.onkeydown=e=>{if(e.key==="Enter")inp.blur();if(e.key==="Escape")td.innerText=orig;}};document.addEventListener("change",e=>{if(e.target&&e.target.id==="categoria"){let b=document.getElementById("nueva_categoria_container");if(!b){b=document.createElement("div");b.id="nueva_categoria_container";b.style.marginTop="8px";b.innerHTML=`<input type="text" id="nueva_categoria" name="nueva_categoria" placeholder="Escribe el nombre de la nueva categoría..." style="width:100%;padding:8px;border:1px solid #ff6600;border-radius:6px;">`;e.target.parentNode.appendChild(b);}b.style.display=e.target.value==="10"?"block":"none";}});setInterval(()=>{const tb=document.querySelector("#lista-productos tbody");if(!tb||tb.dataset.enhanced)return;tb.dataset.enhanced="1";tb.querySelectorAll("tr").forEach(tr=>{const tds=tr.querySelectorAll("td");if(tds.length<7)return;const id=tds[0].innerText.trim().replace("#","");tds[2].title="Doble clic para editar nombre";tds[2].style.cursor="pointer";tds[2].ondblclick=()=>edicionRapidaProducto(id,"nombre_producto",tds[2]);tds[4].title="Doble clic para editar precio";tds[4].style.cursor="pointer";tds[4].ondblclick=()=>edicionRapidaProducto(id,"precio",tds[4]);const st=parseInt(tds[5].innerText.trim(),10);if(!isNaN(st)){tds[5].innerHTML=st>10?`<span style="background:#e8f5e9;color:#2e7d32;padding:3px 8px;border-radius:10px;font-size:12px;font-weight:600;">En stock (${st})</span>`:(st>0?`<span style="background:#fff3e0;color:#ef6c00;padding:3px 8px;border-radius:10px;font-size:12px;font-weight:600;">A pedido</span>`:`<span style="background:#ffebee;color:#c62828;padding:3px 8px;border-radius:10px;font-size:12px;font-weight:600;">Sin stock</span>`);}});},800);
setInterval(()=>{const sec=document.getElementById("productos");if(!sec)return;sec.querySelectorAll("tbody tr").forEach(tr=>{if(tr.dataset.dbl)return;const tds=tr.querySelectorAll("td");if(tds.length<6)return;tr.dataset.dbl="1";const id=tds[0].innerText.trim().replace("#","");tds[2].title="Doble clic para editar nombre";tds[2].style.cursor="pointer";tds[2].ondblclick=()=>edicionRapidaProducto(id,"nombre_producto",tds[2]);tds[4].title="Doble clic para editar precio";tds[4].style.cursor="pointer";tds[4].ondblclick=()=>edicionRapidaProducto(id,"precio",tds[4]);});},800);
window.filtrarUsuarios=()=>{const q=(document.getElementById("buscar-usuario")?.value||"").toLowerCase(),rol=(document.getElementById("filtro-rol-usuario")?.value||"").toLowerCase();const f=window.usuariosCache.filter(u=>(u.nombre_usuario||"").toLowerCase().includes(q)&&(!rol||(u.rol||"").toLowerCase()===rol));paginaUsuarios=1;renderUsuariosVista(f);};window.toggleAllUsuarios=(el)=>{document.querySelectorAll(".usuario-chk").forEach(c=>c.checked=el.checked);actualizarSelUsuarios();};window.actualizarSelUsuarios=()=>{const n=document.querySelectorAll(".usuario-chk:checked").length,b=document.getElementById("btn-eliminar-usuarios-sel"),c=document.getElementById("btn-cancelar-usuarios-sel");if(b){b.style.display=n>0?"inline-block":"none";b.innerHTML="<i class=\"fas fa-trash\"></i> Eliminar ("+n+")";}if(c)c.style.display=n>0?"inline-block":"none";};window.cancelarSelUsuarios=()=>{document.querySelectorAll(".usuario-chk,#selectAllUsuarios").forEach(x=>x.checked=false);actualizarSelUsuarios();};window.eliminarUsuariosSeleccionados=async()=>{const ids=Array.from(document.querySelectorAll(".usuario-chk:checked")).map(c=>c.value);if(!ids.length||!confirm("¿Eliminar "+ids.length+" usuario(s)?"))return;const tk=localStorage.getItem("token");await Promise.all(ids.map(id=>fetch("/api/usuarios/"+id,{method:"DELETE",headers:{Authorization:"Bearer "+tk}})));alert("Usuarios eliminados");cancelarSelUsuarios();location.reload();};
window.toggleVistaUsuarios=()=>{const c=document.getElementById("usuarios-cards"),t=document.querySelector("#usuarios .panel-table-container"),b=document.getElementById("btn-toggle-vista-usuarios");if(!c||!t)return;const p=document.getElementById("paginacion-usuarios");if(p)p.style.display=esCards?"none":"flex";const v=c.style.display!=="none";c.style.display=v?"none":"grid";t.style.display=v?"block":"none";if(b)b.innerHTML=v?"<i class=\"fas fa-th-large\"></i> Vista Cards":"<i class=\"fas fa-table\"></i> Vista Tabla";};window.abrirNuevoUsuario=()=>{const f=document.getElementById("formulario-usuario"),b=document.getElementById("formulario-usuario-container"),t=document.getElementById("titulo-form-usuario"),p=document.getElementById("password_usuario"),r=document.getElementById("req-pass-usuario");if(f){f.reset();delete f.dataset.editId;f.querySelector("button[type=submit]").innerHTML="Registrar Usuario";}if(t)t.textContent="Nuevo Usuario";if(p){p.setAttribute("required","");p.placeholder="";}if(r)r.style.display="inline";if(b){b.style.display="block";b.scrollIntoView({behavior:"smooth"});}};window.cerrarFormUsuario=()=>{const f=document.getElementById("formulario-usuario"),b=document.getElementById("formulario-usuario-container");if(f){f.reset();delete f.dataset.editId;}if(b)b.style.display="none";};window.edicionRapidaUsuario=(id,campo,td)=>{if(td.querySelector("input,select"))return;const orig=td.innerText.trim(),tk=localStorage.getItem("token");if(campo==="rol"){td.innerHTML="<select style=\"padding:4px;border:1px solid #ff6600;border-radius:4px;\"><option value=\"admin\">admin</option><option value=\"empleado\">empleado</option></select>";const s=td.querySelector("select");s.value=orig.toLowerCase();s.focus();const g=()=>{const nv=s.value;if(nv===orig.toLowerCase()){td.innerText=orig;return;}fetch("/api/usuarios/"+id,{method:"PATCH",headers:{"Content-Type":"application/json",Authorization:"Bearer "+tk},body:JSON.stringify({rol:nv})}).then(()=>location.reload());};s.onchange=g;s.onblur=g;}else{td.innerHTML="<input type=\"text\" value=\""+orig+"\" style=\"padding:4px;border:1px solid #ff6600;border-radius:4px;width:100%;\">";const i=td.querySelector("input");i.focus();const g=()=>{const nv=i.value.trim();if(!nv||nv===orig){td.innerText=orig;return;}fetch("/api/usuarios/"+id,{method:"PATCH",headers:{"Content-Type":"application/json",Authorization:"Bearer "+tk},body:JSON.stringify({nombre_usuario:nv})}).then(()=>location.reload());};i.onblur=g;i.onkeydown=e=>{if(e.key==="Enter")i.blur();if(e.key==="Escape")td.innerText=orig;};}};window.limpiarFiltrosUsuarios=()=>{const b=document.getElementById("buscar-usuario"),r=document.getElementById("filtro-rol-usuario");if(b)b.value="";if(r)r.value="";filtrarUsuarios();};window.setFiltroRolUsuario=(rol,btn)=>{const i=document.getElementById("filtro-rol-usuario");if(i)i.value=rol;document.querySelectorAll(".filtro-rol-btn").forEach(b=>b.style.background=b===btn?"":"#adb5bd");filtrarUsuarios();};window.limpiarFiltrosUsuarios=()=>{const b=document.getElementById("buscar-usuario");if(b)b.value="";const first=document.querySelector(".filtro-rol-btn");setFiltroRolUsuario("",first);};
let paginaUsuarios=1,usuariosFiltradosCache=[];window.renderUsuariosVista=(lista)=>{usuariosFiltradosCache=lista;const tbody=document.querySelector("#lista-usuarios tbody"),cardsBox=document.getElementById("usuarios-cards"),pagBox=document.getElementById("paginacion-usuarios");if(!tbody)return;const totalPags=Math.max(1,Math.ceil(lista.length/10));if(paginaUsuarios>totalPags)paginaUsuarios=totalPags;const ini=(paginaUsuarios-1)*10,slice=lista.slice(ini,ini+10);tbody.innerHTML="";if(cardsBox)cardsBox.innerHTML="";if(!slice.length){tbody.innerHTML="<tr><td colspan=\"8\" style=\"text-align:center;\">No hay usuarios</td></tr>";if(pagBox)pagBox.innerHTML="";return;}slice.forEach(u=>{const foto=u.foto_perfil||"./images/logo sin fondo.png",esAdmin=(u.rol||"").toLowerCase()==="admin",activo=u.activo===undefined||u.activo===1||u.activo===true;const bRol=esAdmin?"background:#fff3e0;color:#c85a17;border:1px solid #f5cba7;":"background:#e8f4fd;color:#1b6ca8;border:1px solid #b6d9f4;";const bEst=activo?"background:#e8f8f0;color:#1e8449;border:1px solid #a9dfbf;":"background:#fdecea;color:#c0392b;border:1px solid #f5b7b1;";const tr=document.createElement("tr");tr.innerHTML="<td><input type=\"checkbox\" class=\"usuario-chk\" value=\""+u.id_usuario+"\" onchange=\"actualizarSelUsuarios()\"></td><td>"+u.id_usuario+"</td><td><img src=\""+foto+"\" onerror=\"this.src='./images/logo sin fondo.png'\" style=\"width:38px;height:38px;border-radius:50%;object-fit:cover;border:2px solid #c85a17;\"></td><td ondblclick=\"edicionRapidaUsuario("+u.id_usuario+",'nombre_usuario',this)\" style=\"cursor:pointer;font-weight:500;\">"+u.nombre_usuario+"</td><td>"+u.email_usuario+"</td><td ondblclick=\"edicionRapidaUsuario("+u.id_usuario+",'rol',this)\" style=\"cursor:pointer;\"><span style=\"padding:3px 10px;border-radius:12px;font-size:12px;font-weight:700;text-transform:capitalize;"+bRol+"\">"+u.rol+"</span></td><td><span style=\"padding:3px 10px;border-radius:12px;font-size:12px;font-weight:700;"+bEst+"\">"+(activo?"Activo":"Inactivo")+"</span></td><td><div style=\"display:flex;gap:6px;justify-content:center;\"><button type=\"button\" onclick=\"verDetalleUsuario("+u.id_usuario+")\" style=\"width:32px;height:32px;border:none;border-radius:6px;background:#17a2b8;color:#fff;cursor:pointer;\"><i class=\"fas fa-eye\"></i></button><button type=\"button\" onclick=\"editarUsuario("+u.id_usuario+")\" style=\"width:32px;height:32px;border:none;border-radius:6px;background:#0d6efd;color:#fff;cursor:pointer;\"><i class=\"fas fa-edit\"></i></button><button type=\"button\" onclick=\"eliminarUsuario("+u.id_usuario+")\" style=\"width:32px;height:32px;border:none;border-radius:6px;background:#dc3545;color:#fff;cursor:pointer;\"><i class=\"fas fa-trash\"></i></button></div></td>";tbody.appendChild(tr);if(cardsBox){cardsBox.innerHTML+="<div style=\"background:#fff;border:1px solid #eee;border-top:4px solid #c85a17;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.06);display:flex;flex-direction:column;\"><div style=\"background:#fff6ee;padding:14px 16px;display:flex;align-items:center;gap:12px;border-bottom:1px solid #f3e2d2;\"><img src=\""+foto+"\" onerror=\"this.src='./images/logo sin fondo.png'\" style=\"width:54px;height:54px;border-radius:50%;object-fit:cover;border:2px solid #c85a17;flex-shrink:0;\"><div style=\"text-align:left;min-width:0;\"><div style=\"font-weight:700;color:#222;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;\">"+u.nombre_usuario+"</div><div style=\"font-size:12px;color:#666;\">ID #"+u.id_usuario+"</div></div></div><div style=\"padding:14px 16px;text-align:left;flex:1;\"><div style=\"font-size:13px;color:#444;margin-bottom:10px;word-break:break-all;\"><i class=\"fas fa-envelope\" style=\"color:#c85a17;margin-right:6px;\"></i>"+u.email_usuario+"</div><div style=\"display:flex;gap:6px;flex-wrap:wrap;\"><span style=\"padding:3px 10px;border-radius:12px;font-size:11px;font-weight:700;text-transform:capitalize;"+bRol+"\">"+u.rol+"</span><span style=\"padding:3px 10px;border-radius:12px;font-size:11px;font-weight:700;"+bEst+"\">"+(activo?"Activo":"Inactivo")+"</span></div></div><div style=\"padding:10px 16px;background:#fafafa;border-top:1px solid #eee;display:flex;gap:8px;\"><button type=\"button\" onclick=\"verDetalleUsuario("+u.id_usuario+")\" style=\"flex:1;padding:7px;border:none;border-radius:6px;background:#17a2b8;color:#fff;font-size:12px;font-weight:600;cursor:pointer;\"><i class=\"fas fa-eye\"></i> Ver</button><button type=\"button\" onclick=\"editarUsuario("+u.id_usuario+")\" style=\"flex:1;padding:7px;border:none;border-radius:6px;background:#0d6efd;color:#fff;font-size:12px;font-weight:600;cursor:pointer;\"><i class=\"fas fa-edit\"></i> Editar</button><button type=\"button\" onclick=\"eliminarUsuario("+u.id_usuario+")\" style=\"flex:1;padding:7px;border:none;border-radius:6px;background:#dc3545;color:#fff;font-size:12px;font-weight:600;cursor:pointer;\"><i class=\"fas fa-trash\"></i> Eliminar</button></div></div>";}});if(pagBox){pagBox.innerHTML="<span style=\"font-size:13px;color:#666;\">Mostrando "+(ini+1)+" - "+Math.min(ini+10,lista.length)+" de "+lista.length+" usuarios</span><div style=\"display:flex;gap:8px;align-items:center;\"><button type=\"button\" class=\"boton-panel\" style=\"width:auto;padding:6px 12px;margin:0;background:"+(paginaUsuarios<=1?"#ccc":"#6c757d")+";\" "+(paginaUsuarios<=1?"disabled":"")+" onclick=\"cambiarPaginaUsuarios(-1)\">Anterior</button><span style=\"font-size:13px;font-weight:600;\">Página "+paginaUsuarios+" de "+totalPags+"</span><button type=\"button\" class=\"boton-panel\" style=\"width:auto;padding:6px 12px;margin:0;background:"+(paginaUsuarios>=totalPags?"#ccc":"#6c757d")+";\" "+(paginaUsuarios>=totalPags?"disabled":"")+" onclick=\"cambiarPaginaUsuarios(1)\">Siguiente</button></div>";}};
window.cambiarPaginaUsuarios=(d)=>{paginaUsuarios+=d;renderUsuariosVista(usuariosFiltradosCache);};window.verDetalleUsuario=(id)=>{const u=window.usuariosCache.find(x=>x.id_usuario===id);if(!u)return;const m=document.getElementById("modal-detalle-usuario"),c=document.getElementById("contenido-detalle-usuario");if(!m||!c)return;const foto=u.foto_perfil||"./images/logo sin fondo.png",activo=u.activo===undefined||u.activo===1||u.activo===true,fecha=u.fecha_registro||u.created_at?new Date(u.fecha_registro||u.created_at).toLocaleDateString("es-AR"):"No registrada";c.innerHTML="<div style=\"text-align:center;margin-bottom:16px;\"><img src=\""+foto+"\" onerror=\"this.src='./images/logo sin fondo.png'\" style=\"width:96px;height:96px;border-radius:50%;object-fit:cover;border:3px solid #c85a17;\"><h4 style=\"margin:10px 0 2px 0;font-size:1.2rem;color:#222;\">"+u.nombre_usuario+"</h4><span style=\"font-size:12px;color:#777;\">Usuario #"+u.id_usuario+"</span></div><div style=\"display:grid;gap:10px;font-size:14px;background:#f9f9f9;padding:14px;border-radius:8px;\"><div><strong>Email:</strong> "+u.email_usuario+"</div><div><strong>Rol:</strong> <span style=\"text-transform:capitalize;\">"+u.rol+"</span></div><div><strong>Estado:</strong> "+(activo?"Activo":"Inactivo")+"</div><div><strong>Fecha de registro:</strong> "+fecha+"</div></div>";m.style.display="flex";};window.cerrarDetalleUsuario=()=>{const m=document.getElementById("modal-detalle-usuario");if(m)m.style.display="none";};window.aplicarVistaUsuariosGuardada=()=>{const v=localStorage.getItem("vistaUsuariosAdmin")||"tabla",c=document.getElementById("usuarios-cards"),t=document.querySelector("#usuarios .panel-table-container"),b=document.getElementById("btn-toggle-vista-usuarios");if(!c||!t)return;const esCards=v==="cards";c.style.display=esCards?"grid":"none";t.style.display=esCards?"none":"block";if(b)b.innerHTML=esCards?"<i class=\"fas fa-table\"></i> Vista Tabla":"<i class=\"fas fa-th-large\"></i> Vista Cards";};window.toggleVistaUsuarios=()=>{const actual=localStorage.getItem("vistaUsuariosAdmin")||"tabla";localStorage.setItem("vistaUsuariosAdmin",actual==="tabla"?"cards":"tabla");aplicarVistaUsuariosGuardada();};
window.verDetalleProducto=id=>{const p=(productosData||[]).find(x=>Number(x.id_producto)===Number(id));if(!p)return;let m=document.getElementById("modal-detalle-producto");if(!m){m=document.createElement("div");m.id="modal-detalle-producto";m.style.cssText="position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;";m.onclick=e=>{if(e.target===m)m.style.display="none";};document.body.appendChild(m);}const imgs=(Array.isArray(p.imagenes)&&p.imagenes.length)?p.imagenes.map(i=>getImgUrl(i.url_imagen)):(p.imagen_producto?[getImgUrl(p.imagen_producto)]:[]);const st=Number(p.stock??0);const stTxt=st>10?`En stock (${st})`:(st>0?"A pedido / Fabricación":"Sin stock");m.innerHTML=`<div style="background:#fff;border-radius:12px;max-width:560px;width:100%;max-height:90vh;overflow-y:auto;padding:24px;border-top:4px solid #c85a17;position:relative;"><button onclick="document.getElementById('modal-detalle-producto').style.display='none'" style="position:absolute;top:12px;right:14px;border:none;background:none;font-size:22px;cursor:pointer;color:#666;">×</button><h3 style="margin:0 0 8px;color:#3b2313;">${p.nombre_producto}</h3><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;"><span style="background:#f3e8e0;color:#8b4513;padding:3px 10px;border-radius:12px;font-size:12px;font-weight:600;">${obtenerNombreCategoria(p.id_categoria,p.nombre_categoria)}</span><span style="background:#e8f5e9;color:#2e7d32;padding:3px 10px;border-radius:12px;font-size:12px;font-weight:600;">${stTxt}</span><span style="background:#fff3e0;color:#c85a17;padding:3px 10px;border-radius:12px;font-size:12px;font-weight:700;">$${Number(p.precio||0).toLocaleString("es-AR",{minimumFractionDigits:2})}</span></div>${imgs.length?`<img id="mdp-main" src="${imgs[0]}" style="width:100%;max-height:280px;object-fit:cover;border-radius:8px;margin-bottom:8px;">${imgs.length>1?`<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">${imgs.map(u=>`<img src="${u}" onclick="document.getElementById('mdp-main').src='${u}'" style="width:56px;height:56px;object-fit:cover;border-radius:6px;cursor:pointer;border:2px solid #c85a17;">`).join("")}</div>`:""}`:""}<p style="color:#444;line-height:1.5;white-space:pre-line;margin:10px 0 0;">${p.descripcion_producto||"Sin descripción registrada."}</p></div>`;m.style.display="flex";};