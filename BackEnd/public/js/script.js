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

window.addEventListener("scroll", checkVisibility)
window.addEventListener("load", checkVisibility)