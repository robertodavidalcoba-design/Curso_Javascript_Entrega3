# Sistema Interactivo de Reserva de Vuelos

**Tema:** Sincronización de estado entre DOM y Storage — Entrega N° 8

## Descripción del problema

Una aerolínea necesita un sistema simple, que funcione desde el navegador,
para que un operador registre reservas de vuelo de manera interactiva.
El sistema muestra los asientos disponibles, calcula el costo de cada pasaje
según el peso del equipaje, arma un carrito con los pasajes cargados y calcula
el valor de las cuotas al confirmar la reserva.

Toda la interacción se hace **mediante el DOM**: los datos se ingresan en un
formulario, la información se dibuja en pantalla y cada acción del operador recibe
un mensaje visual. Además, el estado de la aplicación **se guarda en el navegador
(Web Storage)**, por lo que no se pierde al recargar la página.

## Estructura del proyecto

```
/
├── index.html
├── css/
│   └── style.css
└── js/
    └── main.js
```

## Funcionamiento

La pantalla se divide en tres columnas:

### Columna 1 - Asientos disponibles
- Muestra 8 tarjetas de asiento generadas dinámicamente desde el array `asientos`.
- Cada tarjeta tiene un botón **Seleccionar**. El asiento elegido se resalta.
- Los asientos ya agregados al carrito o vendidos se marcan como **Ocupado** y su botón
  queda deshabilitado.

### Columna 2 - Datos del pasajero
1. Se elige un asiento (se muestra como "Asiento seleccionado").
2. Se completan nombre y apellido, DNI / pasaporte, correo electrónico y peso del equipaje.
3. El campo **Exceso de equipaje** se calcula solo al escribir el peso:
   - **Precio base:** $150 (precio del asiento).
   - **Recargo:** +$50 si el equipaje supera los 23 kg.
4. Al presionar **Sumar al carro** se validan los datos:
   - Debe haber un asiento seleccionado.
   - Nombre y DNI no pueden quedar vacíos.
   - El correo debe contener `@`.
   - El peso del equipaje debe ser mayor a 0.
   - No puede repetirse el DNI dentro del carrito.
5. Si todo es correcto, el pasaje se agrega al carrito, el asiento pasa a ocupado
   y el formulario se limpia. Si hay un error, se informa en pantalla sin recargar la página.

### Columna 3 - Carrito de compras
- Lista cada pasaje con asiento, pasajero, total y, si corresponde, el recargo incluido.
- Cada ítem tiene un botón **Quitar**: lo elimina del carrito y libera el asiento.
- Muestra el **total acumulado**, que también completa el campo de precio a financiar.
- Se elige la cantidad de cuotas (6 o 12) y se presiona **Confirmar reserva**, que informa
  los asientos reservados, el total y el valor de cada cuota. Después los pasajes pasan
  a `reservas` y el carrito se vacía (los asientos quedan ocupados).
- El precio a financiar se puede editar a mano; si queda vacío se usa el total del carrito.
- El botón **Reiniciar sistema** borra los datos guardados y libera todos los asientos
  (pide confirmación con `confirm()` para evitar borrados accidentales).

## Feedback visual

Cada acción muestra un mensaje en pantalla durante 4 segundos
(función `mostrarFeedback`):

| Situación | Mensaje | Estilo |
|---|---|---|
| Pasaje agregado | "Pasaje para ... agregado al carrito." | verde |
| Pasaje quitado | "Se quitó el asiento N° ... del carrito." | rojo |
| Datos inválidos | Mensaje según el error | rojo |
| Reserva confirmada | Asientos, total y cuotas | verde |
| Carrito vacío al confirmar | "El carrito está vacío" | rojo |
| Sistema reiniciado | "Sistema reiniciado." | verde |

## Estructura de datos

El estado de la aplicación vive en tres arrays de objetos:

**Asientos** (`asientos`): se define al inicio (`asientosInicial`) y se renderiza en pantalla.
Solo guarda el estado del asiento, no los datos del pasajero.

```javascript
{ id: 1, nombre: "asiento 1", precio: 150, ocupado: false }
```

**Carrito** (`carrito`): comienza vacío (`[]`). Cada pasaje agregado es un objeto:

```javascript
{
  asientoId: 1,
  asiento: "asiento 1",
  pasajero: "ANA GÓMEZ",
  dni: "23841290",
  email: "ana@gmail.com",
  pesoEquipaje: 25,
  recargo: 50,
  total: 200
}
```

**Reservas** (`reservas`): registro de los pasajes vendidos. Al confirmar la reserva,
los objetos del carrito se copian acá antes de vaciarlo, con la misma forma que el
objeto anterior.

| Acción | `carrito` | `reservas` | `asientos` |
|---|---|---|---|
| Agregar al carrito | + pasaje | sin cambios | `ocupado: true` |
| Quitar del carrito | − pasaje | sin cambios | `ocupado: false` |
| Confirmar reserva | se vacía | + pasajes del carrito | siguen `ocupado: true` |
| Reiniciar sistema | se vacía | se vacía | todos `ocupado: false` |

## Web Storage

La aplicación usa Web Storage para que el estado sobreviva a recargas de página.
Como el storage solo guarda **strings**, los arrays se convierten con `JSON.stringify()`
al guardar y con `JSON.parse()` al leer.

| Storage | Clave | Contenido | Duración |
|---|---|---|---|
| `localStorage` | `flyAsientos` | array `asientos` | permanente |
| `localStorage` | `flyCarrito` | array `carrito` | permanente |
| `localStorage` | `flyReservas` | array `reservas` | permanente |
| `sessionStorage` | `flyUltimaReserva` | comprobante de la última reserva (asientos, total, cuotas, valor de cuota) | solo mientras la pestaña esté abierta |

Funciones de sincronización:

- `cargarDesdeStorage(clave, valorPorDefecto)`: lee y deserializa con `JSON.parse`.
  Usa `try/catch` y el operador `||` para devolver un valor por defecto si la clave no existe
  o el contenido es inválido.
- `guardarEnStorage(clave, datos)`: serializa con `JSON.stringify` y guarda con `setItem`.
- `sincronizarEstado()`: guarda `carrito`, `asientos` y `reservas` juntos, para que el
  storage siempre refleje lo que se ve en el DOM.
- `reiniciarSistema()`: borra con `removeItem` solo las claves de esta aplicación.
  No se usa `localStorage.clear()` porque eliminaría también datos de otras aplicaciones
  del mismo dominio.

**Flujo de sincronización:** al iniciar se carga el estado desde el storage, se dibuja en
el DOM, y cada acción del usuario (agregar, quitar, confirmar, reiniciar) modifica los
arrays, los guarda en el storage y vuelve a renderizar la vista.

## Renderizado dinámico

Cada vez que cambia un array se vuelve a dibujar la vista:

- `renderizarAsientos(lista)`: recorre el array con `forEach` y arma cada tarjeta con
  `createElement`, `classList`, `dataset` y `append`.
- `renderizarCarrito()`: dibuja los pasajes del carrito con template literals (backticks)
  e `innerHTML`, y recalcula el total.

## Operadores y sintaxis moderna aplicados

### Operador ternario (`condición ? caso1 : caso2`)

```javascript
botonSeleccionar.textContent = ocupado ? "Ocupado" : "Seleccionar"
const calcularRecargo = (pesoMaleta) => excedePeso(pesoMaleta, limiteEquipaje) ? recargoExceso : 0
const detalleRecargo = recargo > 0 ? ` (incluye recargo $${recargo})` : ""
inputPrecio.value = totalCarrito > 0 ? totalCarrito : ""
```

### Operadores lógicos (`||` y `&&`) con return implícito

```javascript
// OR: valor por defecto si lo anterior es falsy
return JSON.parse(localStorage.getItem(clave)) || valorPorDefecto
const peso = Number(inputPesoEquipaje.value) || 0

// AND: ejecuta la acción solo si la condición se cumple
boton && quitarDelCarrito(Number(boton.dataset.id))
```

### Spread (`...`)

- **Spread de arrays** para agregar sin mutar (en lugar de `push`):
  ```javascript
  carrito = [...carrito, item]
  reservas = [...reservas, ...carrito]
  ```
- **Spread de objetos** para copiar un objeto y modificar solo una propiedad:
  ```javascript
  asientos = asientos.map((a) => a.id === asientoId ? { ...a, ocupado: true } : a)
  asientos = asientosInicial.map((a) => ({ ...a }))   // copia independiente de la plantilla
  ```
- **Spread en llamadas a funciones:**
  ```javascript
  const totalCarrito = sumarMontos(...preciosCarrito)
  ```

### Rest parameters

La función `sumarMontos` recibe una cantidad indeterminada de números, los agrupa en un
array y los suma con `reduce`:

```javascript
function sumarMontos(...numeros) {
  return numeros.reduce((acum, n) => acum + n, 0)
}
```

### Desestructuración

- **De objetos:**
  ```javascript
  const { id, nombre, precio, ocupado } = asiento
  ```
- **Con alias**, para dar nombres más descriptivos y evitar choques de nombres:
  ```javascript
  const {
    id: asientoId,
    nombre: asientoNombre,
    precio: precioAsiento,
  } = asientoSeleccionado
  ```
- **En parámetros de funciones:**
  ```javascript
  carrito.forEach(({ asientoId, pasajero, total, recargo }) => { ... })
  const numerosAsientos = carrito.map(({ asientoId }) => `N° ${asientoId}`)
  ```

## Métodos de arrays utilizados

- **forEach():** recorre `asientos` y `carrito` para dibujarlos en pantalla.
- **map():** actualiza el estado de un asiento sin mutar el array original, y arma la lista
  de asientos reservados y los totales del carrito.
- **filter():** `quitarDelCarrito` deja todos los pasajes menos el quitado.
- **reduce():** acumula los montos dentro de `sumarMontos`.
- **some():** controla que el DNI no esté repetido en el carrito.

## Eventos utilizados

| Evento | Elemento | Acción |
|---|---|---|
| `click` | botones "Seleccionar" (uno por tarjeta, creados al renderizar) | elige el asiento |
| `click` | botón "Sumar al carro" | valida y agrega el pasaje |
| `click` | botones "Quitar" (delegado en la lista del carrito) | quita el pasaje |
| `click` | botón "Confirmar reserva" | confirma y calcula cuotas |
| `click` | botón "Reiniciar sistema" | borra el storage y restaura el estado |
| `input` | peso de equipaje | calcula el exceso |

Los botones "Quitar" se generan dinámicamente, por lo que se usa **delegación de
eventos**: un único listener en la lista detecta el botón presionado con `closest`.

## Tipos de funciones aplicadas

- **Funciones flecha:** `excedePeso` y `calcularRecargo`.
- **Funciones con rest parameters:** `sumarMontos`.
- **Funciones de storage:** `cargarDesdeStorage`, `guardarEnStorage`, `sincronizarEstado`.
- **Funciones de validación:** `datosFormularioValidos`.
- **Funciones de renderizado:** `renderizarAsientos`, `renderizarCarrito`.
- **Funciones de interacción:** `seleccionarAsiento`, `agregarAlCarrito`,
  `quitarDelCarrito`, `limpiarFormulario`, `confirmarReserva`, `reiniciarSistema`.
- **Función de feedback:** `mostrarFeedback`.

## Ámbito de las variables (Scope)

- **Variables globales:** las constantes (`recargoExceso`, `limiteEquipaje`, las claves del
  storage), los arrays `asientos`, `carrito` y `reservas`, `asientoSeleccionado` y las
  referencias a los elementos del DOM. Mantienen el estado de la aplicación.
- **Variables locales:** las declaradas dentro de las funciones (`nombre`, `dni`,
  `email`, `peso`, `recargo`, `item`, `totalCarrito`, `valorCuota`, etc.).

## Datos iniciales

| Variable | Valor |
|---|---|
| Asientos disponibles | 8 |
| Precio por asiento | $150 |
| Recargo por exceso | $50 |
| Límite de equipaje | 23 kg |
| Cuotas disponibles | 6 o 12 |

## Consideraciones de seguridad

Web Storage **no es una caja fuerte**: cualquier script o persona con acceso al navegador
puede leer los datos. Por eso esta aplicación no guarda contraseñas ni datos de tarjetas.
Los datos de pasajeros (nombre, DNI, correo) se guardan en `localStorage` únicamente con
fines educativos; en una aplicación real deberían almacenarse en un servidor.

El almacenamiento también es limitado (aproximadamente entre 5 MB y 10 MB), más que
suficiente para los arrays de texto de este proyecto.

## Ejecución

Abrir `index.html` en un navegador (con `css/style.css` y `js/main.js` en sus
carpetas) y operar desde la pantalla. No requiere instalación ni servidor.

Para ver el contenido guardado: **F12 → pestaña Application → Local Storage / Session Storage**.