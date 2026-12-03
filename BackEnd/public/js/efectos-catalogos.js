// ====== EFECTOS AVANZADOS PARA CATÁLOGO ======
// Autor: Casa Muebla Carpintería
// Descripción: Efectos visuales y animaciones para el catálogo
// Fecha: 2024

document.addEventListener("DOMContentLoaded", () => {
  // ====== INICIALIZAR EFECTOS ======
  function inicializarEfectos() {
    inicializarAOS()
    configurarContadores()
    configurarEfectosScroll()
    configurarParticulas()
    configurarEfectosHover()
    configurarAnimacionesCards()
  }

  // ====== INICIALIZAR AOS (Animate On Scroll) ======
  function inicializarAOS() {
    if (typeof AOS !== "undefined") {
      AOS.init({
        duration: 800,
        easing: "ease-in-out",
        once: true,
        offset: 100,
        delay: 100,
      })
    } else {
      console.warn("AOS is not defined. Make sure it is properly imported.")
    }
  }

  // ====== CONTADORES ANIMADOS ======
  function configurarContadores() {
    const contadores = document.querySelectorAll(".stat-number")
    const observerContadores = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animarContador(entry.target)
            observerContadores.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.5 },
    )

    contadores.forEach((contador) => {
      observerContadores.observe(contador)
    })
  }

  function animarContador(elemento) {
    const objetivo = Number.parseInt(elemento.getAttribute("data-count"))
    const duracion = 2000
    const incremento = objetivo / (duracion / 16)
    let actual = 0

    const timer = setInterval(() => {
      actual += incremento
      if (actual >= objetivo) {
        elemento.textContent = objetivo.toLocaleString()
        clearInterval(timer)
      } else {
        elemento.textContent = Math.floor(actual).toLocaleString()
      }
    }, 16)
  }

  // ====== EFECTOS DE SCROLL ======
  function configurarEfectosScroll() {
    // Parallax en el banner
    window.addEventListener("scroll", () => {
      const scrolled = window.pageYOffset
      const banner = document.querySelector(".banner-catalogo")
      if (banner) {
        banner.style.transform = `translateY(${scrolled * 0.5}px)`
      }
    })

    // Animación de cards al hacer scroll
    const observerCards = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry, index) => {
          if (entry.isIntersecting) {
            setTimeout(() => {
              entry.target.classList.add("visible")
            }, index * 100)
          }
        })
      },
      { threshold: 0.1 },
    )

    // Observar cards cuando se cargan
    const observarCards = () => {
      const cards = document.querySelectorAll(".producto-card:not(.visible)")
      cards.forEach((card) => {
        observerCards.observe(card)
      })
    }

    // Llamar cuando se cargan los productos
    const originalRenderizar = window.renderizarProductos
    if (typeof originalRenderizar === "function") {
      window.renderizarProductos = function (...args) {
        originalRenderizar.apply(this, args)
        setTimeout(observarCards, 100)
      }
    }
  }

  // ====== PARTÍCULAS FLOTANTES ======
  function configurarParticulas() {
    const banner = document.querySelector(".banner-particles")
    if (!banner) return

    // Crear partículas adicionales
    for (let i = 0; i < 15; i++) {
      const particula = document.createElement("div")
      particula.className = "particula-flotante"
      particula.style.cssText = `
                position: absolute;
                width: ${Math.random() * 10 + 5}px;
                height: ${Math.random() * 10 + 5}px;
                background: rgba(255, 255, 255, ${Math.random() * 0.3 + 0.1});
                border-radius: 50%;
                left: ${Math.random() * 100}%;
                top: ${Math.random() * 100}%;
                animation: flotar ${Math.random() * 10 + 5}s ease-in-out infinite;
                animation-delay: ${Math.random() * 5}s;
            `
      banner.appendChild(particula)
    }

    // CSS para animación de partículas
    const style = document.createElement("style")
    style.textContent = `
            @keyframes flotar {
                0%, 100% { 
                    transform: translateY(0px) translateX(0px) rotate(0deg); 
                    opacity: 0.1;
                }
                25% { 
                    transform: translateY(-20px) translateX(10px) rotate(90deg); 
                    opacity: 0.3;
                }
                50% { 
                    transform: translateY(-10px) translateX(-10px) rotate(180deg); 
                    opacity: 0.2;
                }
                75% { 
                    transform: translateY(-30px) translateX(5px) rotate(270deg); 
                    opacity: 0.4;
                }
            }
        `
    document.head.appendChild(style)
  }

  // ====== EFECTOS DE HOVER AVANZADOS ======
  function configurarEfectosHover() {
    // Efecto de inclinación en cards
    document.addEventListener("mousemove", (e) => {
      const cards = document.querySelectorAll(".producto-card")
      cards.forEach((card) => {
        const rect = card.getBoundingClientRect()
        const x = e.clientX - rect.left
        const y = e.clientY - rect.top

        if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
          const centerX = rect.width / 2
          const centerY = rect.height / 2
          const rotateX = (y - centerY) / 10
          const rotateY = (centerX - x) / 10

          card.style.transform = `
                        translateY(-15px) 
                        scale(1.02) 
                        rotateX(${rotateX}deg) 
                        rotateY(${rotateY}deg)
                        perspective(1000px)
                    `
        }
      })
    })

    // Resetear transformación cuando el mouse sale
    document.addEventListener("mouseleave", () => {
      const cards = document.querySelectorAll(".producto-card")
      cards.forEach((card) => {
        card.style.transform = ""
      })
    })
  }

  // ====== ANIMACIONES DE CARDS ======
  function configurarAnimacionesCards() {
    // Efecto de ondas al hacer clic
    document.addEventListener("click", (e) => {
      if (e.target.matches(".btn-cotizar, .btn-contactar")) {
        crearOnda(e.target, e)
      }
    })
  }

  function crearOnda(elemento, evento) {
    const rect = elemento.getBoundingClientRect()
    const x = evento.clientX - rect.left
    const y = evento.clientY - rect.top

    const onda = document.createElement("span")
    onda.style.cssText = `
            position: absolute;
            left: ${x}px;
            top: ${y}px;
            width: 0;
            height: 0;
            border-radius: 50%;
            background: rgba(255, 255, 255, 0.6);
            transform: translate(-50%, -50%);
            animation: onda 0.6s ease-out;
            pointer-events: none;
            z-index: 1000;
        `

    elemento.style.position = "relative"
    elemento.appendChild(onda)

    // CSS para animación de onda
    if (!document.querySelector("#onda-style")) {
      const style = document.createElement("style")
      style.id = "onda-style"
      style.textContent = `
                @keyframes onda {
                    to {
                        width: 200px;
                        height: 200px;
                        opacity: 0;
                    }
                }
            `
      document.head.appendChild(style)
    }

    setTimeout(() => {
      onda.remove()
    }, 600)
  }

  // ====== EFECTOS DE CARGA ======
  function mostrarCargaConEfectos() {
    const loading = document.getElementById("loading-catalogo")
    if (loading) {
      // Agregar puntos animados
      const puntos = document.createElement("div")
      puntos.innerHTML = `
                <div class="puntos-carga">
                    <span></span>
                    <span></span>
                    <span></span>
                </div>
            `

      const style = document.createElement("style")
      style.textContent = `
                .puntos-carga {
                    display: flex;
                    gap: 5px;
                    justify-content: center;
                    margin-top: 20px;
                }
                .puntos-carga span {
                    width: 10px;
                    height: 10px;
                    background: var(--color_text-primary);
                    border-radius: 50%;
                    animation: puntoCarga 1.4s ease-in-out infinite both;
                }
                .puntos-carga span:nth-child(1) { animation-delay: -0.32s; }
                .puntos-carga span:nth-child(2) { animation-delay: -0.16s; }
                @keyframes puntoCarga {
                    0%, 80%, 100% { transform: scale(0); }
                    40% { transform: scale(1); }
                }
            `
      document.head.appendChild(style)
      loading.appendChild(puntos)
    }
  }

  // ====== EFECTOS DE TRANSICIÓN ENTRE VISTAS ======
  function configurarTransicionVistas() {
    const originalCambiarVista = window.cambiarVista
    if (typeof originalCambiarVista === "function") {
      window.cambiarVista = (vista) => {
        const grid = document.getElementById("productos-grid")
        grid.style.opacity = "0"
        grid.style.transform = "translateY(20px)"

        setTimeout(() => {
          originalCambiarVista(vista)
          grid.style.transition = "all 0.3s ease"
          grid.style.opacity = "1"
          grid.style.transform = "translateY(0)"
        }, 150)
      }
    }
  }

  // ====== EFECTOS DE BÚSQUEDA ======
  function configurarEfectosBusqueda() {
    const inputBusqueda = document.getElementById("buscar-catalogo")
    if (inputBusqueda) {
      inputBusqueda.addEventListener("focus", () => {
        inputBusqueda.parentElement.style.transform = "scale(1.02)"
        inputBusqueda.parentElement.style.boxShadow = "0 10px 30px rgba(102, 126, 234, 0.2)"
      })

      inputBusqueda.addEventListener("blur", () => {
        inputBusqueda.parentElement.style.transform = "scale(1)"
        inputBusqueda.parentElement.style.boxShadow = "none"
      })
    }
  }

  // ====== CURSOR PERSONALIZADO ======
  function configurarCursorPersonalizado() {
    const cursor = document.createElement("div")
    cursor.className = "cursor-personalizado"
    cursor.style.cssText = `
            position: fixed;
            width: 20px;
            height: 20px;
            background: var(--gradient-primary);
            border-radius: 50%;
            pointer-events: none;
            z-index: 9999;
            transition: transform 0.1s ease;
            opacity: 0;
        `
    document.body.appendChild(cursor)

    document.addEventListener("mousemove", (e) => {
      cursor.style.left = e.clientX - 10 + "px"
      cursor.style.top = e.clientY - 10 + "px"
      cursor.style.opacity = "0.7"
    })

    document.addEventListener("mouseenter", () => {
      cursor.style.opacity = "0.7"
    })

    document.addEventListener("mouseleave", () => {
      cursor.style.opacity = "0"
    })

    // Efecto especial en elementos interactivos
    const elementosInteractivos = ".producto-card, .btn-cotizar, .btn-contactar, .btn-vista"
    document.addEventListener("mouseover", (e) => {
      if (e.target.matches(elementosInteractivos)) {
        cursor.style.transform = "scale(2)"
        cursor.style.background = "var(--gradient-secondary)"
      }
    })

    document.addEventListener("mouseout", (e) => {
      if (e.target.matches(elementosInteractivos)) {
        cursor.style.transform = "scale(1)"
        cursor.style.background = "var(--gradient-primary)"
      }
    })
  }

  // ====== INICIALIZAR TODOS LOS EFECTOS ======
  inicializarEfectos()
  mostrarCargaConEfectos()
  configurarTransicionVistas()
  configurarEfectosBusqueda()
  configurarCursorPersonalizado()

  // Reinicializar efectos cuando se cargan productos
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.type === "childList" && mutation.target.id === "productos-grid") {
        setTimeout(() => {
          if (typeof AOS !== "undefined") {
            AOS.refresh()
          }
          configurarAnimacionesCards()
        }, 100)
      }
    })
  })

  const productosGrid = document.getElementById("productos-grid")
  if (productosGrid) {
    observer.observe(productosGrid, { childList: true })
  }
})
