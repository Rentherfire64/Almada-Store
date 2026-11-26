let carrito = JSON.parse(localStorage.getItem("carritoAlmadaStore")) || [];
let productosCatalogo = [];

const contenedorProductos = document.getElementById("productos-container");
const estadoCarga = document.getElementById("estado-carga");
const buscadorInput = document.getElementById("buscador-productos");
const filtroCategoria = document.getElementById("filtro-categoria");
const contenedorCarrito = document.getElementById("carrito-items");
const contadorCarrito = document.getElementById("contador-carrito");
const totalCarrito = document.getElementById("carrito-total");
const mensajeCarrito = document.getElementById("mensaje-carrito");
const btnVaciar = document.getElementById("btn-vaciar");
const btnFinalizar = document.getElementById("btn-finalizar");
const formularioContacto = document.getElementById("formulario-contacto");
const mensajeFormulario = document.getElementById("mensaje-formulario");
const toastNotificacion = document.getElementById("toast-notificacion");

let toastTimer;

function mostrarToast(texto) {
    toastNotificacion.textContent = texto;
    toastNotificacion.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toastNotificacion.classList.remove("visible");
    }, 2600);
}

// 1. CONSUMO DE API REST CON FETCH
async function obtenerProductos() {
    try {
        const respuesta = await fetch("https://fakestoreapi.com/products?limit=12");
        if (!respuesta.ok) {
            throw new Error(`Error HTTP: ${respuesta.status}`);
        }
        productosCatalogo = await respuesta.json();
        estadoCarga.style.display = "none";
        cargarCategorias(productosCatalogo);
        renderizarProductos(productosCatalogo);
    } catch (error) {
        estadoCarga.textContent = "No se pudo conectar con la API de productos. Revisá tu conexión e intentá nuevamente.";
        console.error("Error al obtener productos:", error);
    }
}

// Cargar opciones únicas de categorías en el <select>
function cargarCategorias(productos) {
    const categoriasUnicas = [...new Set(productos.map((p) => p.category))];
    categoriasUnicas.forEach((cat) => {
        const option = document.createElement("option");
        option.value = cat;
        option.textContent = cat.charAt(0).toUpperCase() + cat.slice(1);
        filtroCategoria.appendChild(option);
    });
}

// Filtrado combinado por texto y categoría
function filtrarProductos() {
    const texto = buscadorInput.value.trim().toLowerCase();
    const categoria = filtroCategoria.value;

    const filtrados = productosCatalogo.filter((prod) => {
        const coincideTexto = prod.title.toLowerCase().includes(texto) || prod.description.toLowerCase().includes(texto);
        const coincideCategoria = categoria === "todas" || prod.category === categoria;
        return coincideTexto && coincideCategoria;
    });

    renderizarProductos(filtrados);
}

buscadorInput.addEventListener("input", filtrarProductos);
filtroCategoria.addEventListener("change", filtrarProductos);

// 2. RENDERIZADO DE TARJETAS EN EL DOM
function renderizarProductos(productos) {
    contenedorProductos.innerHTML = "";

    if (productos.length === 0) {
        contenedorProductos.innerHTML = "<p class='estado-carga'>No se encontraron productos que coincidan con tu búsqueda.</p>";
        return;
    }

    productos.forEach((producto) => {
        const card = document.createElement("article");
        card.className = "card-producto";

        card.innerHTML = `
            <div>
                <span class="card-categoria">${producto.category}</span>
                <div class="card-img-wrapper">
                    <img src="${producto.image}" alt="${producto.title}" loading="lazy">
                </div>
                <h3>${producto.title}</h3>
                <p>${producto.description.slice(0, 75)}...</p>
            </div>
            <div class="card-footer">
                <span class="precio">$${producto.price.toFixed(2)}</span>
                <button type="button" class="btn-agregar" data-id="${producto.id}">
                    + Agregar al carrito
                </button>
            </div>
        `;

        contenedorProductos.appendChild(card);
    });
}

contenedorProductos.addEventListener("click", (e) => {
    if (e.target.classList.contains("btn-agregar")) {
        const idProducto = Number(e.target.dataset.id);
        agregarAlCarrito(idProducto);
    }
});

// 3. CARRITO DE COMPRAS Y LOCALSTORAGE
function guardarCarrito() {
    localStorage.setItem("carritoAlmadaStore", JSON.stringify(carrito));
}

function agregarAlCarrito(id) {
    const itemExistente = carrito.find((item) => item.id === id);

    if (itemExistente) {
        itemExistente.cantidad += 1;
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
    mostrarToast("Producto agregado al carrito");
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
    mostrarToast("Producto eliminado");
}

function actualizarInterfazCarrito() {
    contenedorCarrito.innerHTML = "";

    if (carrito.length === 0) {
        contenedorCarrito.innerHTML = "<p class='carrito-vacio'>Tu carrito está vacío. ¡Agregá productos desde el catálogo!</p>";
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
            <img src="${item.image}" alt="${item.title}">
            <div class="carrito-item-info">
                <h4>${item.title}</h4>
                <p>Unitario: $${item.price.toFixed(2)} &bull; <strong>Subtotal: $${subtotal.toFixed(2)}</strong></p>
            </div>
            <div class="carrito-item-controles">
                <button type="button" class="btn-restar" data-id="${item.id}" aria-label="Disminuir cantidad">-</button>
                <span class="cantidad-valor">${item.cantidad}</span>
                <button type="button" class="btn-sumar" data-id="${item.id}" aria-label="Aumentar cantidad">+</button>
                <button type="button" class="btn-eliminar" data-id="${item.id}" aria-label="Eliminar producto">Eliminar</button>
            </div>
        `;
        contenedorCarrito.appendChild(fila);
    });

    contadorCarrito.textContent = totalUnidades;
    totalCarrito.textContent = totalPrecio.toFixed(2);
}

contenedorCarrito.addEventListener("click", (e) => {
    const id = Number(e.target.dataset.id);
    if (!id) return;

    if (e.target.classList.contains("btn-sumar")) cambiarCantidad(id, 1);
    if (e.target.classList.contains("btn-restar")) cambiarCantidad(id, -1);
    if (e.target.classList.contains("btn-eliminar")) eliminarDelCarrito(id);
});

btnVaciar.addEventListener("click", () => {
    if (carrito.length === 0) return;
    carrito = [];
    guardarCarrito();
    actualizarInterfazCarrito();
    mostrarToast("Carrito vaciado");
});

btnFinalizar.addEventListener("click", () => {
    if (carrito.length === 0) {
        mensajeCarrito.textContent = "Agregá al menos un producto antes de finalizar la compra.";
        mensajeCarrito.style.color = "#ef4444";
        return;
    }
    carrito = [];
    guardarCarrito();
    actualizarInterfazCarrito();
    mensajeCarrito.textContent = "¡Compra realizada con éxito! Gracias por elegir ALMADA Store.";
    mensajeCarrito.style.color = "#10b981";
    setTimeout(() => {
        mensajeCarrito.textContent = "";
    }, 4500);
});

// 4. VALIDACIÓN DEL FORMULARIO DE CONTACTO
formularioContacto.addEventListener("submit", (e) => {
    const nombre = document.getElementById("nombre").value.trim();
    const email = document.getElementById("email").value.trim();
    const mensaje = document.getElementById("mensaje").value.trim();
    const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!nombre || !email || !mensaje) {
        e.preventDefault();
        mensajeFormulario.textContent = "Por favor, completá todos los campos obligatorios.";
        mensajeFormulario.style.color = "#ef4444";
        return;
    }

    if (!regexEmail.test(email)) {
        e.preventDefault();
        mensajeFormulario.textContent = "Ingresá un correo electrónico válido.";
        mensajeFormulario.style.color = "#ef4444";
        return;
    }

    mensajeFormulario.textContent = "Validación correcta. Enviando mensaje...";
    mensajeFormulario.style.color = "#10b981";
});

document.addEventListener("DOMContentLoaded", () => {
    obtenerProductos();
    actualizarInterfazCarrito();
});
