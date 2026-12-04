const precioBase = 150.0
const recargoExceso = 50.0
const limiteEquipaje = 23.0
const storeKeyCarrito = "flyCarrito"
const storeKeyAsientos = "flyAsientos"
const sessionKeyUltimaReserva = "flyUltimaReserva"
const storeKeyReservas = "flyReservas"

const asientosInicial = [
  { id: 1, nombre: "asiento 1", precio: 150, ocupado: false },
  { id: 2, nombre: "asiento 2", precio: 150, ocupado: false },
  { id: 3, nombre: "asiento 3", precio: 150, ocupado: false },
  { id: 4, nombre: "asiento 4", precio: 150, ocupado: false },
  { id: 5, nombre: "asiento 5", precio: 150, ocupado: false },
  { id: 6, nombre: "asiento 6", precio: 150, ocupado: false },
  { id: 7, nombre: "asiento 7", precio: 150, ocupado: false },
  { id: 8, nombre: "asiento 8", precio: 150, ocupado: false },
]

function cargarDesdeStorage(clave, valorPorDefecto) {
  try {
    return JSON.parse(localStorage.getItem(clave)) || valorPorDefecto
  } catch {
    return valorPorDefecto
  }
}

function guardarEnStorage(clave, datos) {
  localStorage.setItem(clave, JSON.stringify(datos))
}

function sincronizarEstado() {
  guardarEnStorage(storeKeyCarrito, carrito)
  guardarEnStorage(storeKeyAsientos, asientos)
  guardarEnStorage(storeKeyReservas, reservas)
}

let reservas = cargarDesdeStorage(storeKeyReservas, [])
let asientos = cargarDesdeStorage(storeKeyAsientos, asientosInicial)
let carrito = cargarDesdeStorage(storeKeyCarrito, [])
let asientoSeleccionado = null

const contenedorAsientos = document.getElementById("pasajeros-container")
const formPasajero = document.getElementById("form-pasajero")
const inputPrecio = document.getElementById("precio")
const labelAsiento = document.getElementById("label-asiento-seleccionado")
const listaCarrito = document.getElementById("carrito-lista")
const spanTotal = document.getElementById("carrito-total")
const botonAgregar = document.getElementById("AgregarCarro")
const inputPesoEquipaje = document.getElementById("peso-equipaje")
const inputExcesoEquipaje = document.getElementById("exceso-equipaje")
const botonConfirmar = document.getElementById("confirmar-reserva")
const selectCuotas = document.getElementById("cuotas")
const mensajeForm = document.getElementById("edicion-pasajeros")
const feedbackCarrito = document.getElementById("feedback-carrito")
const botonReiniciar = document.getElementById("reiniciar-sistema")

function sumarMontos(...numeros) {
  return numeros.reduce((acum, n) => acum + n, 0)
}

function mostrarFeedback(contenedor, texto, tipo = "error") {
  contenedor.innerHTML = `<p class="feedback-${tipo}">${texto}</p>`
  setTimeout(() => {
    contenedor.innerHTML = ""
  }, 4000)
}

function renderizarAsientos(listaAsientos) {
  let html = ""

  listaAsientos.forEach((asiento) => {
    const esSeleccionado = asientoSeleccionado && asientoSeleccionado.id === asiento.id
    const clase = asiento.ocupado
      ? "asiento-comprado"
      : esSeleccionado
      ? "asiento-seleccionado"
      : ""

    html += `
      <div class="tarjeta-asiento ${clase}">
        <h3>${asiento.nombre}</h3>
        <p>Precio: $${asiento.precio}</p>
        <button type="button" class="btn-seleccionar" ${asiento.ocupado ? "disabled" : ""}>
          ${asiento.ocupado ? "Ocupado" : "Seleccionar"}
        </button>
      </div>`
  })

  contenedorAsientos.innerHTML = html

  const botones = contenedorAsientos.querySelectorAll(".btn-seleccionar")
  botones.forEach((boton, indice) => {
    if (!listaAsientos[indice].ocupado) {
      boton.addEventListener("click", () => seleccionarAsiento(listaAsientos[indice]))
    }
  })
}

function seleccionarAsiento(asiento) {
  asientoSeleccionado = asiento
  labelAsiento.innerHTML = `Asiento seleccionado: <span class="asiento-activo">N° ${asiento.id} (${asiento.nombre}) - $${asiento.precio}</span>`
  inputPrecio.value = asiento.precio
  renderizarAsientos(asientos)
}

// ------------------------------------------------------------
// Carrito
// ------------------------------------------------------------

const excedePeso = (peso, limite) => peso > limite

function calcularRecargo(pesoMaleta) {
  if (excedePeso(pesoMaleta, limiteEquipaje)) {
    return recargoExceso
  }
  return 0
}

function actualizarExcesoEquipaje() {
  const peso = Number(inputPesoEquipaje.value) || 0
  inputExcesoEquipaje.value = calcularRecargo(peso)
}

inputPesoEquipaje.addEventListener("input", actualizarExcesoEquipaje)

function datosFormularioValidos(nombre, dni, email, peso) {
  let valido = true

  if (!asientoSeleccionado) {
    mostrarFeedback(mensajeForm, "Primero seleccioná un asiento", "error")
    valido = false
  }
  if (nombre === "" || dni === "") {
    mostrarFeedback(mensajeForm, "Completá nombre y DNI", "error")
    valido = false
  }
  if (!email.includes("@")) {
    mostrarFeedback(mensajeForm, "Ingresá un correo electrónico válido", "error")
    valido = false
  }
  if (isNaN(peso) || peso <= 0) {
    mostrarFeedback(mensajeForm, "El peso del equipaje debe ser mayor a 0", "error")
    valido = false
  }
  if (carrito.some((item) => item.dni === dni)) {
    mostrarFeedback(mensajeForm, "Ya existe un pasaje cargado con ese DNI", "error")
    valido = false
  }

  return valido
}

function agregarAlCarrito() {
  const nombre = document.getElementById("nombre-pasajero").value.trim().toUpperCase()
  const dni = document.getElementById("dni-pasajero").value.trim()
  const email = document.getElementById("email-pasajero").value.trim()
  const peso = Number(document.getElementById("peso-equipaje").value)

  if (datosFormularioValidos(nombre, dni, email, peso)) {
    const {
      id: asientoId,
      nombre: asientoNombre,
      precio: precioAsiento,
    } = asientoSeleccionado

    const precioBaseIngresado = Number(inputPrecio.value) || precioAsiento
    const recargo = Number(inputExcesoEquipaje.value) || calcularRecargo(peso)
    const totalPasaje = sumarMontos(precioBaseIngresado, recargo)

    const item = {
      asientoId,
      asiento: asientoNombre,
      pasajero: nombre,
      dni,
      email,
      pesoEquipaje: peso,
      recargo,
      total: totalPasaje,
    }

    carrito = [...carrito, item]
    asientos = asientos.map((a) => (a.id === asientoId ? { ...a, ocupado: true } : a))

    sincronizarEstado()
    mostrarFeedback(mensajeForm, `Pasaje para ${item.pasajero} agregado al carrito.`, "exito")
    console.log("Pasaje agregado:", item)

    limpiarFormulario()
    renderizarAsientos(asientos)
    renderizarCarrito()
  }
}

function quitarDelCarrito(asientoId) {
  carrito = carrito.filter((item) => item.asientoId !== asientoId)
  asientos = asientos.map((a) => (a.id === asientoId ? { ...a, ocupado: false } : a))

  sincronizarEstado()
  mostrarFeedback(feedbackCarrito, `Se quitó el asiento N° ${asientoId} del carrito.`, "error")

  renderizarAsientos(asientos)
  renderizarCarrito()
}

function renderizarCarrito() {
  let html = ""

  carrito.forEach(({ asientoId, pasajero, total, recargo }) => {
    const detalleRecargo = recargo > 0 ? ` (incluye recargo $${recargo})` : ""

    html += `
      <li class="item-carrito">
        <span>
          Asiento N° ${asientoId} | ${pasajero} | $${total}${detalleRecargo}
        </span>
        <button type="button" class="btn-quitar">Quitar</button>
      </li>`
  })

  listaCarrito.innerHTML = html

  const botonesQuitar = listaCarrito.querySelectorAll(".btn-quitar")
  botonesQuitar.forEach((boton, indice) => {
    boton.addEventListener("click", () => quitarDelCarrito(carrito[indice].asientoId))
  })

  const preciosCarrito = carrito.map((item) => item.total)
  const totalCarrito = sumarMontos(...preciosCarrito)

  spanTotal.textContent = totalCarrito
  inputPrecio.value = totalCarrito > 0 ? totalCarrito : ""
}

function limpiarFormulario() {
  formPasajero.reset()
  asientoSeleccionado = null
  inputExcesoEquipaje.value = 0
  labelAsiento.textContent = "Asiento seleccionado: Ninguno"
}

function confirmarReserva() {
  if (carrito.length === 0) {
    mostrarFeedback(feedbackCarrito, "El carrito está vacío", "error")
  } else {
    const totalIngresado = Number(inputPrecio.value)
    const totalCarrito = sumarMontos(...carrito.map((item) => item.total))
    const totalFinal = totalIngresado > 0 ? totalIngresado : totalCarrito
    const cantidadCuotas = Number(selectCuotas.value)
    const valorCuota = (totalFinal / cantidadCuotas).toFixed(2)

    let numerosAsientos = ""
    for (const item of carrito) {
      numerosAsientos +=
        numerosAsientos === "" ? `N° ${item.asientoId}` : `, N° ${item.asientoId}`
    }

    sessionStorage.setItem(
      sessionKeyUltimaReserva,
      JSON.stringify({
        asientos: numerosAsientos,
        total: totalFinal,
        cuotas: cantidadCuotas,
        valorCuota,
      })
    )

    mostrarFeedback(
      feedbackCarrito,
      `¡Reserva confirmada! Asientos: ${numerosAsientos} | Total: $${totalFinal} (${cantidadCuotas} cuotas de $${valorCuota})`,
      "exito"
    )

    reservas = [...reservas, ...carrito]
    carrito = []
    sincronizarEstado()

    renderizarAsientos(asientos)
    renderizarCarrito()
  }
}

function reiniciarSistema() {
  const confirmado = confirm(
    "Se borraran el carrito, las reservas y se liberaran todos los asientos. ¿Continuar?"
  )

  if (confirmado) {
    localStorage.removeItem(storeKeyCarrito)
    localStorage.removeItem(storeKeyAsientos)
    localStorage.removeItem(storeKeyReservas)
    sessionStorage.removeItem(sessionKeyUltimaReserva)

    asientos = asientosInicial.map((a) => ({ ...a }))
    carrito = []
    reservas = []

    limpiarFormulario()
    renderizarAsientos(asientos)
    renderizarCarrito()
    mostrarFeedback(feedbackCarrito, "Sistema reiniciado.", "exito")
  }
}

botonConfirmar.addEventListener("click", confirmarReserva)
botonAgregar.addEventListener("click", agregarAlCarrito)
botonReiniciar.addEventListener("click", reiniciarSistema)

renderizarAsientos(asientos)
renderizarCarrito()