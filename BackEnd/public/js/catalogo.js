// ====== CATÁLOGO PÚBLICO - JAVASCRIPT ======
// Autor: Casa Muebla Carpintería
// Descripción: Funcionalidad del catálogo público de productos
// Fecha: 2024

// ====== CATÁLOGO PÚBLICO - CASA MUEBLA ======

document.addEventListener("DOMContentLoaded", () => {
  const API_URL = (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1" ? "http://localhost:3001/api" : "/api");
  const NUMERO_WHATSAPP = "5491112345678";

  // Configuración de paginación: Mostramos de a 10 productos
  const PRODUCTOS_POR_PAGINA = 10;
  let paginaActual = 1;

  let productosData = [];
  let productosFiltrados = [];
  let categoriasData = [];

  const loadingCatalogo = document.getElementById("loading-catalogo");
  const productosGrid = document.getElementById("productos-grid");
  const sinResultados = document.getElementById("sin-resultados");
  const buscarInput = document.getElementById("buscar-catalogo");
  const filtroCategoria = document.getElementById("filtro-categoria-catalogo");
  const filtroAmbiente = document.getElementById("filtro-ambiente-catalogo");
  const filtroOrden = document.getElementById("filtro-orden-catalogo");
  const containerChips = document.getElementById("chips-filtros-activos");
  
  const btnCargarMas = document.getElementById("btn-cargar-mas");
  const contadorProductos = document.getElementById("contador-productos");

  // Elementos del Modal
  const modal = document.getElementById("modal-producto");
  const btnCerrarModal = document.getElementById("cerrar-modal");

  function inicializar() {
    cargarCategorias();
    cargarProductos();
    configurarEventosFiltros();
    configurarEventosModal();
  }

  async function cargarCategorias() {
    try {
      const res = await fetch(`${API_URL}/categorias`);
      if (!res.ok) return;
      const data = await res.json();
      categoriasData = Array.isArray(data) ? data : (data.categorias || []);
      
      if (filtroCategoria) {
        filtroCategoria.innerHTML = '<option value="">Todas las categorías</option>';
        categoriasData.forEach((cat) => {
          const option = document.createElement("option");
          option.value = cat.id_categoria;
          option.textContent = cat.nombre_categoria;
          filtroCategoria.appendChild(option);
        });
      }
    } catch (err) {
      console.error("Error al cargar categorías:", err);
    }
  }

  async function cargarProductos() {
    mostrarLoading(true);
    try {
      const res = await fetch(`${API_URL}/productos`);
      if (!res.ok) throw new Error("Error en la respuesta");
      
      const data = await res.json();
      productosData = Array.isArray(data) ? data : (data.productos || []);
      
      mostrarLoading(false);
      aplicarFiltros();
    } catch (err) {
      console.error("Error al cargar muebles:", err);
      mostrarLoading(false);
      if (productosGrid) {
        productosGrid.innerHTML = `<p class="mensaje-error-grid">No se pudieron cargar los muebles. Revisa la conexión con la API.</p>`;
      }
    }
  }

  function aplicarFiltros() {
    const texto = buscarInput ? buscarInput.value.toLowerCase().trim() : "";
    const categoria = filtroCategoria ? filtroCategoria.value : "";
    const ambiente = filtroAmbiente ? filtroAmbiente.value.toLowerCase() : "";
    const orden = filtroOrden ? filtroOrden.value : "nombre-asc";

    // 1. Filtrar
    productosFiltrados = productosData.filter((prod) => {
      const coincideNombre = prod.nombre_producto && prod.nombre_producto.toLowerCase().includes(texto);
      const coincideDesc = prod.descripcion_producto && prod.descripcion_producto.toLowerCase().includes(texto);
      const coincideMadera = prod.madera && prod.madera.toLowerCase().includes(texto);
      const coincideTexto = coincideNombre || coincideDesc || coincideMadera;

      const coincideCategoria = categoria === "" || prod.id_categoria == categoria;
      
      const coincideAmbiente = ambiente === "" || 
        (prod.ambiente && prod.ambiente.toLowerCase() === ambiente) ||
        (prod.descripcion_producto && prod.descripcion_producto.toLowerCase().includes(ambiente));

      return coincideTexto && coincideCategoria && coincideAmbiente;
    });

    // 2. Ordenar
    productosFiltrados.sort((a, b) => {
      const nombreA = (a.nombre_producto || "").toLowerCase();
      const nombreB = (b.nombre_producto || "").toLowerCase();
      
      if (orden === "nombre-asc") return nombreA.localeCompare(nombreB);
      if (orden === "nombre-desc") return nombreB.localeCompare(nombreA);
      return 0;
    });

    paginaActual = 1;
    renderizarChips();
    renderizarPagina();
  }

  // --- RENDERIZADO DE CHIPS / PILLS ---
  function renderizarChips() {
    if (!containerChips) return;
    containerChips.innerHTML = "";

    const chips = [];

    // Chip Búsqueda
    if (buscarInput && buscarInput.value.trim() !== "") {
      chips.push({
        label: `Búsqueda: "${buscarInput.value.trim()}"`,
        onRemove: () => {
          buscarInput.value = "";
          aplicarFiltros();
        }
      });
    }

    // Chip Categoría
    if (filtroCategoria && filtroCategoria.value !== "") {
      const catObj = categoriasData.find(c => c.id_categoria == filtroCategoria.value);
      const nombreCat = catObj ? catObj.nombre_categoria : "Categoría";
      chips.push({
        label: `Categoría: ${nombreCat}`,
        onRemove: () => {
          filtroCategoria.value = "";
          aplicarFiltros();
        }
      });
    }

    // Chip Ambiente
    if (filtroAmbiente && filtroAmbiente.value !== "") {
      chips.push({
        label: `Ambiente: ${filtroAmbiente.value}`,
        onRemove: () => {
          filtroAmbiente.value = "";
          aplicarFiltros();
        }
      });
    }

    if (chips.length === 0) {
      containerChips.style.display = "none";
      return;
    }

    containerChips.style.display = "flex";

    chips.forEach(chip => {
      const el = document.createElement("span");
      el.className = "chip-pill";
      el.innerHTML = `${chip.label} <i class="fas fa-times chip-remove"></i>`;
      el.querySelector(".chip-remove").addEventListener("click", chip.onRemove);
      containerChips.appendChild(el);
    });

    // Botón Limpiar Todos
    if (chips.length > 1) {
      const btnLimpiar = document.createElement("button");
      btnLimpiar.className = "btn-limpiar-chips";
      btnLimpiar.textContent = "Limpiar todos";
      btnLimpiar.addEventListener("click", () => {
        if (buscarInput) buscarInput.value = "";
        if (filtroCategoria) filtroCategoria.value = "";
        if (filtroAmbiente) filtroAmbiente.value = "";
        aplicarFiltros();
      });
      containerChips.appendChild(btnLimpiar);
    }
  }

  function renderizarPagina() {
    if (!productosGrid || !sinResultados) return;

    const totalRes = productosFiltrados.length;

    if (totalRes === 0) {
      productosGrid.style.display = "none";
      sinResultados.style.display = "block";
      if (btnCargarMas) btnCargarMas.style.display = "none";
      if (contadorProductos) contadorProductos.textContent = "";
      return;
    }

    productosGrid.style.display = "grid";
    sinResultados.style.display = "none";

    const limiteActual = paginaActual * PRODUCTOS_POR_PAGINA;
    const productosAMostrar = productosFiltrados.slice(0, limiteActual);

    productosGrid.innerHTML = "";
    productosAMostrar.forEach((producto) => {
      const card = crearCardProducto(producto);
      productosGrid.appendChild(card);
    });

    if (btnCargarMas) {
      btnCargarMas.style.display = limiteActual < totalRes ? "inline-flex" : "none";
    }

    if (contadorProductos) {
      const mostrados = Math.min(limiteActual, totalRes);
      contadorProductos.textContent = `Mostrando ${mostrados} de ${totalRes} muebles`;
    }
  }

  function configurarEventosFiltros() {
    if (buscarInput) buscarInput.addEventListener("input", aplicarFiltros);
    if (filtroCategoria) filtroCategoria.addEventListener("change", aplicarFiltros);
    if (filtroAmbiente) filtroAmbiente.addEventListener("change", aplicarFiltros);
    if (filtroOrden) filtroOrden.addEventListener("change", aplicarFiltros);

    if (btnCargarMas) {
      btnCargarMas.addEventListener("click", () => {
        paginaActual++;
        renderizarPagina();
      });
    }
  }

  function crearCardProducto(producto) {
    const card = document.createElement("div");
    card.className = "producto-card";

    const tieneImagen = producto.imagen_producto && producto.imagen_producto.trim() !== "";
    const imagenSrc = tieneImagen
      ? (producto.imagen_producto.startsWith("http") ? producto.imagen_producto : `/uploads/${producto.imagen_producto}`)
      : "./images/logo sin fondo.png";


    // Muestra la insignia SOLO si hay madera registrada para el producto
    const st=Number(producto.stock??15);const badgeStock=st>10?`<span style="position:absolute;top:10px;right:10px;background:#2e7d32;color:#fff;padding:4px 10px;border-radius:12px;font-size:12px;font-weight:600;z-index:2;">En stock</span>`:(st>0?`<span style="position:absolute;top:10px;right:10px;background:#ed6c02;color:#fff;padding:4px 10px;border-radius:12px;font-size:12px;font-weight:600;z-index:2;">A pedido / Fabricación</span>`:`<span style="position:absolute;top:10px;right:10px;background:#c62828;color:#fff;padding:4px 10px;border-radius:12px;font-size:12px;font-weight:600;z-index:2;">Sin stock</span>`);const badgeMaderaHTML=(producto.madera&&producto.madera.trim()!=="")?`<span class="badge-madera">${producto.madera}</span>${badgeStock}`:badgeStock;

    card.innerHTML = `
      <div class="producto-imagen">
          ${badgeMaderaHTML}
          <img src="${imagenSrc}" alt="${producto.nombre_producto}" onerror="this.onerror=null; this.src='./images/logo sin fondo.png'; this.classList.add('img-fallback-logo');">
      </div>
      <div class="producto-info">
          <h3 class="producto-nombre">${producto.nombre_producto}</h3>
          <p class="producto-descripcion">${producto.descripcion_producto || 'Mueble de diseño artesanal fabricado con maderas de primera calidad.'}</p>
          <button class="btn-cotizar btn-cotizar-card">
              <i class="fab fa-whatsapp"></i> Cotizar por WhatsApp
          </button>
      </div>
    `;

    const imgCont = card.querySelector(".producto-imagen");
    const titulo = card.querySelector(".producto-nombre");
    const btnCotizar = card.querySelector(".btn-cotizar-card");

    imgCont.addEventListener("click", () => abrirModalDetalle(producto));
    titulo.addEventListener("click", () => abrirModalDetalle(producto));
    btnCotizar.addEventListener("click", (e) => {
      e.stopPropagation();
      cotizarWhatsApp(producto.nombre_producto);
    });

    return card;
  }
  
  // --- LÓGICA DEL MODAL ---
  function abrirModalDetalle(producto) {
    const modalImg = document.getElementById("modal-img");
    const modalTitulo = document.getElementById("modal-titulo");
    const modalDesc = document.getElementById("modal-descripcion");
    const modalBadge = document.getElementById("modal-badge-madera");
    const modalBtn = document.getElementById("modal-btn-whatsapp");

    if (!modal) return;

    const tieneImagen = producto.imagen_producto && producto.imagen_producto.trim() !== "";
    const imagenSrc = tieneImagen
      ? (producto.imagen_producto.startsWith("http") ? producto.imagen_producto : `/uploads/${producto.imagen_producto}`)
      : "./images/logo sin fondo.png";


    modalImg.src=imagenSrc;const thumbs=document.getElementById("modal-galeria-thumbs");if(thumbs){const lista=(Array.isArray(producto.imagenes)&&producto.imagenes.length)?producto.imagenes.map(i=>i.url_imagen.startsWith("http")?i.url_imagen:`/uploads/${i.url_imagen}`):(tieneImagen?[imagenSrc]:[]);thumbs.innerHTML=lista.length>1?lista.map(u=>`<img src="${u}" style="width:58px;height:58px;object-fit:cover;border-radius:6px;cursor:pointer;border:2px solid #d96b27;" onclick="document.getElementById('modal-img').src='${u}'">`).join(""):"";}
    modalImg.onerror = function() {
      this.onerror = null;
      this.src = './images/logo sin fondo.png';
      this.classList.add('img-fallback-logo');
    };

    if (!tieneImagen) {
      modalImg.classList.add('img-fallback-logo');
    } else {
      modalImg.classList.remove('img-fallback-logo');
    }

    modalTitulo.textContent = producto.nombre_producto;
    modalDesc.textContent = producto.descripcion_producto || "Mueble artesanal con acabado profesional. Consultanos por variaciones en lustre o dimensiones.";

    // Modal: ocultar badge si no especifica madera
    if (producto.madera && producto.madera.trim() !== "") {
      modalBadge.textContent = producto.madera;
      modalBadge.style.display = "inline-block";
    } else {
      modalBadge.style.display = "none";
    }
    
    modalBtn.onclick = () => cotizarWhatsApp(producto.nombre_producto);

    modal.classList.add("active");
  }

  function cerrarModal() {
    if (modal) modal.classList.remove("active");
  }

  function configurarEventosModal() {
    if (btnCerrarModal) {
      btnCerrarModal.addEventListener("click", cerrarModal);
    }
    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) cerrarModal();
      });
    }
  }

  function mostrarLoading(mostrar) {
    if (loadingCatalogo) loadingCatalogo.style.display = mostrar ? "block" : "none";
    if (productosGrid) productosGrid.style.display = mostrar ? "none" : "grid";
  }

  window.cotizarWhatsApp = (nombreMueble) => {
    const mensaje = `Hola Casa Muebla! 👋 Quisiera solicitar presupuesto para el mueble: *${nombreMueble}*.`;
    window.open(`https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(mensaje)}`, "_blank");
  };

  inicializar();
});