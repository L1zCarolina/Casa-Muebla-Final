// Definición dinámica de la API según el entorno
const API_URL =
  window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1" ? "http://localhost:3001/api" : "/api")
    : "/api"

// Selectores para barra de navegación y modo oscuro
const body = document.querySelector("body"),
  nav = document.querySelector("nav"),
  modeToggle = document.querySelector(".dark-light"),
  searchToggle = document.querySelector(".searchToggle"),
  siderbarOpen = document.querySelector(".siderbarOpen"),
  siderbarClose = document.querySelector(".siderbarClose")

// Recuperar modo oscuro guardado
const getMode = localStorage.getItem("mode")
if (getMode && getMode === "dark-mode") {
  body.classList.add("dark")
  if (modeToggle) {
    modeToggle.classList.add("active")
  }
}

// Alternar entre modo oscuro y claro
if (modeToggle) {
  modeToggle.addEventListener("click", () => {
    modeToggle.classList.toggle("active")
    body.classList.toggle("dark")

    if (!body.classList.contains("dark")) {
      localStorage.setItem("mode", "light-mode")
    } else {
      localStorage.setItem("mode", "dark-mode")
    }
  })
}

// Alternar cuadro de búsqueda
if (searchToggle) {
  searchToggle.addEventListener("click", () => {
    searchToggle.classList.toggle("active")
  })
}

// Alternar barra lateral móvil
if (siderbarOpen) {
  siderbarOpen.addEventListener("click", () => {
    nav.classList.add("active")
  })
}

if (body) {
  body.addEventListener("click", (e) => {
    const clickedElm = e.target
    if (nav && !clickedElm.classList.contains("siderbarOpen") && !clickedElm.classList.contains("menu")) {
      nav.classList.remove("active")
    }
  })
}

//// FUNCIONES GLOBALES DE SESION Y TOKEN ////

function isTokenExpired(token) {
  if (!token) return true
  try {
    const payload = JSON.parse(atob(token.split(".")[1]))
    return payload.exp * 1000 < Date.now()
  } catch (e) {
    return true
  }
}

function cerrarSesion() {
  console.log("Cerrando sesión...")
  localStorage.removeItem("token")
  localStorage.removeItem("usuario")
  window.location.href = "mi-cuenta.html?logout=true"
}

function estaAutenticado() {
  const token = localStorage.getItem("token")
  if (!token || isTokenExpired(token)) {
    localStorage.removeItem("token")
    localStorage.removeItem("usuario")
    return false
  }
  return true
}

// Configuración general al cargar el DOM
document.addEventListener("DOMContentLoaded", () => {
  // Proteger enlaces que requieren inicio de sesión
  const authLinks = document.querySelectorAll("[data-require-auth]")
  authLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      if (!estaAutenticado()) {
        e.preventDefault()
        alert("Debes iniciar sesión para acceder a esta página")
        window.location.href = "mi-cuenta.html"
      }
    })
  })

  // Configurar botones de deslogueo
  const logoutButtons = document.querySelectorAll(".btn-cerrar-sesion, [data-action='logout']")
  logoutButtons.forEach((button) => {
    button.addEventListener("click", (e) => {
      e.preventDefault()
      cerrarSesion()
    })
  })
})

//// INICIALIZACIÓN DE SPLIDE SLIDER (Solo si existe en pantalla) ////
document.addEventListener("DOMContentLoaded", () => {
  let splide
  var splideElement = document.querySelector(".splide")
  
  if (splideElement) {
    splide = new Splide(".splide", {
      type: "loop",
      autoplay: false,
      interval: 5000,
      pauseOnHover: false,
      pauseOnFocus: false,
      rewind: true,
      speed: 1000,
      arrows: true,
      pagination: true,
      breakpoints: {
        640: {
          arrows: false,
        },
      },
    })

    splide.mount()

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            splide.Components.Autoplay.play()
          } else {
            splide.Components.Autoplay.pause()
          }
        })
      },
      { threshold: 0.5 }
    )

    observer.observe(splideElement)
  }
})

//// ANIMACIÓN DE NÚMEROS ESTADÍSTICOS ////
function animateNumber(el, target) {
  let current = 0
  const increment = target > 100 ? 10 : 1
  const timer = setInterval(() => {
    current += increment
    el.textContent = current
    if (current >= target) {
      clearInterval(timer)
      el.textContent = target
    }
  }, 20)
}

function checkVisibility() {
  const statistics = document.querySelectorAll(".estadistica .numero")
  statistics.forEach((stat) => {
    const rect = stat.getBoundingClientRect()
    const windowHeight = window.innerHeight || document.documentElement.clientHeight
    if (rect.top <= windowHeight && rect.bottom >= 0 && !stat.classList.contains("animated")) {
      animateNumber(stat, Number.parseInt(stat.getAttribute("data-valor")))
      stat.classList.add("animated")
    }
  })
}

// Botón flotante global de WhatsApp en todas las páginas públicas
document.addEventListener("DOMContentLoaded", () => {
  const esPanelInterno =
    window.location.pathname.includes("admin-panel") ||
    window.location.pathname.includes("empleado-panel");

  if (!esPanelInterno && !document.querySelector(".whatsapp-float")) {
    const numeroWhatsApp = "5491112345678"; // Reemplazá por el número real de la carpintería
    const mensaje = encodeURIComponent("Hola Casa Muebla Carpintería, quisiera hacer una consulta.");
    const btnWsp = document.createElement("a");
    btnWsp.href = `https://wa.me/${numeroWhatsApp}?text=${mensaje}`;
    btnWsp.target = "_blank";
    btnWsp.rel = "noopener noreferrer";
    btnWsp.className = "whatsapp-float";
    btnWsp.title = "Contactar por WhatsApp";
    btnWsp.innerHTML = '<i class="fab fa-whatsapp"></i>';
    btnWsp.style.cssText =
      "position:fixed;bottom:22px;right:22px;width:56px;height:56px;background:#25d366;color:#fff;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:30px;box-shadow:0 4px 12px rgba(0,0,0,0.25);z-index:9999;text-decoration:none;transition:transform 0.2s;";
    btnWsp.onmouseenter = () => (btnWsp.style.transform = "scale(1.1)");
    btnWsp.onmouseleave = () => (btnWsp.style.transform = "scale(1)");
    document.body.appendChild(btnWsp);
  }
});

window.addEventListener("scroll", checkVisibility)
window.addEventListener("load", checkVisibility)
document.addEventListener("DOMContentLoaded",async()=>{const u=JSON.parse(localStorage.getItem("usuario")||"null"),t=localStorage.getItem("token");document.querySelectorAll("a[href*=\"mi-cuenta.html\"]").forEach(a=>{if(t&&u&&!isTokenExpired(t)){const r=(u.rol||"").toLowerCase();a.href=r==="admin"?"admin-panel.html":r==="empleado"?"empleado-panel.html":"mi-cuenta.html";a.textContent=r==="admin"?"Panel Admin":r==="empleado"?"Panel Empleado":"Mi Cuenta";}});const grid=document.querySelector("#grid-productos-destacados,.grid-productos");if(grid){try{const res=await fetch(API_URL+"/productos");const data=await res.json();const list=(Array.isArray(data)?data:data.productos||[]).slice(0,4);if(list.length)grid.innerHTML=list.map(x=>{const img=x.imagen_url||x.imagen||(x.imagenes&&x.imagenes[0]?.url)||"";const src=img.startsWith("http")?img:(img?"/uploads/"+img.replace(/^\/?uploads\//,""):"./images/trabajos/mueble1.jpg");return"<div class=\"producto-card\"><img src=\""+src+"\" alt=\""+(x.nombre_producto||x.nombre)+"\"><h3>"+(x.nombre_producto||x.nombre)+"</h3><p>$"+Number(x.precio||0).toLocaleString("es-AR")+"</p><a href=\"catalogo.html\" class=\"btn\">Ver más</a></div>";}).join("");}catch(e){console.error(e);}}const form=document.querySelector("#nombre")?.closest("form");if(form&&location.pathname.includes("contacto")){form.addEventListener("submit",async e=>{e.preventDefault();const btn=form.querySelector("button[type=submit],input[type=submit]");if(btn)btn.disabled=true;const fd=new FormData(form),raw=Object.fromEntries(fd.entries()),body={nombre:raw.nombre,email:raw.email,telefono:raw.telefono||null,asunto:(raw.servicio?"["+raw.servicio+"] ":"")+(raw.asunto||"Consulta web"),mensaje:raw.mensaje};try{let r=await fetch(API_URL+"/contactos",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});alert(r.ok?"¡Consulta enviada con éxito! Nos pondremos en contacto pronto.":"No se pudo enviar la consulta. Intenta nuevamente.");if(r.ok)form.reset();}catch(err){alert("Error de conexión al enviar el mensaje.");}finally{if(btn)btn.disabled=false;}});}});