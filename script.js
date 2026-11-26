// Estado inicial del carrito recuperado desde localStorage
let carrito = JSON.parse(localStorage.getItem("carritoAlmadaStore")) || [];
let productosCatalogo = [];

// Referencias al DOM
const contenedorProductos = document.getElementById("productos-container");
const estadoCarga = document.getElementById("estado-carga");
const contenedorCarrito = document.getElementById("carrito-items");
const contadorCarrito = document.getElementById("contador-carrito");
const totalCarrito = document.getElementById("carrito-total");
const mensajeCarrito = document.getElementById("mensaje-carrito");
const btnVaciar = document.getElementById("btn-vaciar");
const btnFinalizar = document.getElementById("btn-finalizar");
const formularioContacto = document.getElementById("formulario-contacto");
const mensajeFormulario = document.getElementById("mensaje-formulario");

// 1. CONSUMO DE API REST CON FETCH
async function obtenerProductos() {
    try {
        const respuesta = await fetch("https://fakestoreapi.com/products?limit=8");
        if (!respuesta.ok) {
            throw new Error("No se pudieron cargar los productos desde la API.");
        }
        productosCatalogo = await respuesta.json();
        estadoCarga.style.display = "none";
        renderizarProductos(productosCatalogo);
    } catch (error) {
        estadoCarga.textContent = "Ocurrió un error al cargar el catálogo. Intentá nuevamente más tarde.";
        console.error(error);
    }
}

// 2. RENDERIZADO DE CARDS EN EL DOM
function renderizarProductos(productos) {
    contenedorProductos.innerHTML = "";

    productos.forEach((producto) => {
        const card = document.createElement("article");
        card.className = "card-producto";

        card.innerHTML = `
            <img src="${producto.image}" alt="${producto.title}" loading="lazy">
            <h3>${producto.title}</h3>
            <p>${producto.description.slice(0, 80)}...</p>
            <span class="precio">$${producto.price.toFixed(2)}</span>
            <button type="button" class="btn-agregar" data-id="${producto.id}">
                Agregar al carrito
            </button>
        `;

        contenedorProductos.appendChild(card);
    });
}

// Delegación de eventos para agregar productos al carrito
contenedorProductos.addEventListener("click", (e) => {
    if (e.target.classList.contains("btn-agregar")) {
        const idProducto = Number(e.target.dataset.id);
        agregarAlCarrito(idProducto);
    }
});

// 3. FUNCIONES DEL CARRITO Y PERSISTENCIA EN LOCALSTORAGE
function guardarCarrito() {
    localStorage.setItem("carritoAlmadaStore", JSON.stringify(carrito));
}

function agregarAlCarrito(id) {
    const productoExistente = carrito.find((item) => item.id === id);

    if (productoExistente) {
        productoExistente.cantidad += 1;
    } else {
        const producto = productosCatalogo.find((p) => p.id === id);
        if (producto) {
            carrito.push({
                id: producto.id,
                title: producto.title,
                price: producto.price,
                image: producto.image,
                cantidad: 1
            });
        }
    }

    guardarCarrito();
    actualizarInterfazCarrito();
    mostrarFeedbackCarrito("Producto agregado al carrito.");
}

function cambiarCantidad(id, delta) {
    const item = carrito.find((prod) => prod.id === id);
    if (!item) return;

    item.cantidad += delta;

    if (item.cantidad <= 0) {
        eliminarDelCarrito(id);
        return;
    }

    guardarCarrito();
    actualizarInterfazCarrito();
}

function eliminarDelCarrito(id) {
    carrito = carrito.filter((item) => item.id !== id);
    guardarCarrito();
    actualizarInterfazCarrito();
    mostrarFeedbackCarrito("Producto eliminado del carrito.");
}

function actualizarInterfazCarrito() {
    contenedorCarrito.innerHTML = "";

    if (carrito.length === 0) {
        contenedorCarrito.innerHTML = "<p>Tu carrito está vacío.</p>";
        contadorCarrito.textContent = "0";
        totalCarrito.textContent = "0.00";
        return;
    }

    let totalUnidades = 0;
    let totalPrecio = 0;

    carrito.forEach((item) => {
        const subtotal = item.price * item.cantidad;
        totalUnidades += item.cantidad;
        totalPrecio += subtotal;

        const fila = document.createElement("div");
        fila.className = "carrito-item";
        fila.innerHTML = `
            <img src="${item.image}" alt="${item.title}" width="50">
            <div class="carrito-item-info">
                <h4>${item.title}</h4>
                <p>Precio unitario: $${item.price.toFixed(2)} | Subtotal: $${subtotal.toFixed(2)}</p>
            </div>
            <div class="carrito-item-controles">
                <button type="button" class="btn-restar" data-id="${item.id}" aria-label="Disminuir cantidad">-</button>
                <span>${item.cantidad}</span>
                <button type="button" class="btn-sumar" data-id="${item.id}" aria-label="Aumentar cantidad">+</button>
                <button type="button" class="btn-eliminar" data-id="${item.id}" aria-label="Eliminar producto">Eliminar</button>
            </div>
        `;
        contenedorCarrito.appendChild(fila);
    });

    contadorCarrito.textContent = totalUnidades;
    totalCarrito.textContent = totalPrecio.toFixed(2);
}

// Eventos dentro del carrito (sumar, restar, eliminar)
contenedorCarrito.addEventListener("click", (e) => {
    const id = Number(e.target.dataset.id);
    if (!id) return;

    if (e.target.classList.contains("btn-sumar")) cambiarCantidad(id, 1);
    if (e.target.classList.contains("btn-restar")) cambiarCantidad(id, -1);
    if (e.target.classList.contains("btn-eliminar")) eliminarDelCarrito(id);
});

btnVaciar.addEventListener("click", () => {
    carrito = [];
    guardarCarrito();
    actualizarInterfazCarrito();
    mostrarFeedbackCarrito("El carrito fue vaciado.");
});

btnFinalizar.addEventListener("click", () => {
    if (carrito.length === 0) {
        mostrarFeedbackCarrito("Agregá al menos un producto antes de finalizar la compra.");
        return;
    }
    carrito = [];
    guardarCarrito();
    actualizarInterfazCarrito();
    mostrarFeedbackCarrito("¡Compra realizada con éxito! Gracias por elegir ALMADA Store.");
});

function mostrarFeedbackCarrito(texto) {
    mensajeCarrito.textContent = texto;
    setTimeout(() => {
        mensajeCarrito.textContent = "";
    }, 3000);
}

// 4. VALIDACIÓN DEL FORMULARIO DE CONTACTO
formularioContacto.addEventListener("submit", (e) => {
    const nombre = document.getElementById("nombre").value.trim();
    const email = document.getElementById("email").value.trim();
    const mensaje = document.getElementById("mensaje").value.trim();
    const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!nombre || !email || !mensaje) {
        e.preventDefault();
        mensajeFormulario.textContent = "Por favor, completá todos los campos obligatorios.";
        mensajeFormulario.style.color = "#d93025";
        return;
    }

    if (!regexEmail.test(email)) {
        e.preventDefault();
        mensajeFormulario.textContent = "Ingresá un correo electrónico válido.";
        mensajeFormulario.style.color = "#d93025";
        return;
    }

    mensajeFormulario.textContent = "Validación correcta. Enviando mensaje...";
    mensajeFormulario.style.color = "#188038";
});

// Inicialización al cargar la página
document.addEventListener("DOMContentLoaded", () => {
    obtenerProductos();
    actualizarInterfazCarrito();
});
