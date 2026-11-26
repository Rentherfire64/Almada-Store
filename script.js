// Tasa de conversión referencial USD -> ARS
const COTIZACION_ARS = 1200;

const TRADUCCION_CATEGORIAS = {
    "electronics": "Electrónica",
    "jewelery": "Joyería y Accesorios",
    "men's clothing": "Indumentaria Hombre",
    "women's clothing": "Indumentaria Mujer"
};

let carrito = JSON.parse(localStorage.getItem("carritoAlmadaStore")) || [];
let productosCatalogo = [];

// Referencias DOM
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

// Referencias Modal Checkout
const modalCheckout = document.getElementById("modal-checkout");
const btnCerrarModal = document.getElementById("btn-cerrar-modal");
const formCheckout = document.getElementById("form-checkout");
const checkoutMonto = document.getElementById("checkout-monto");
const mensajeCheckout = document.getElementById("mensaje-checkout");
const btnConfirmarPago = document.getElementById("btn-confirmar-pago");

const inputTitular = document.getElementById("tarjeta-titular");
const inputNumero = document.getElementById("tarjeta-numero");
const inputVencimiento = document.getElementById("tarjeta-vencimiento");
const inputCvv = document.getElementById("tarjeta-cvv");

const previewTitular = document.getElementById("preview-titular");
const previewNumero = document.getElementById("preview-numero");
const previewVencimiento = document.getElementById("preview-vencimiento");

let toastTimer;

// Formateador de moneda en Pesos Argentinos
function formatearARS(valor) {
    return Math.round(valor).toLocaleString("es-AR");
}

function traducirCategoria(cat) {
    return TRADUCCION_CATEGORIAS[cat] || (cat.charAt(0).toUpperCase() + cat.slice(1));
}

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
        const respuesta = await fetch("https://fakestoreapi.com/products");
        if (!respuesta.ok) {
            throw new Error(`Error HTTP: ${respuesta.status}`);
        }
        const datos = await respuesta.json();

        // Convertimos los precios a Pesos Argentinos (ARS)
        productosCatalogo = datos.map((prod) => ({
            ...prod,
            precioARS: Math.round(prod.price * COTIZACION_ARS),
            categoriaES: traducirCategoria(prod.category)
        }));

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
        option.textContent = traducirCategoria(cat);
        filtroCategoria.appendChild(option);
    });
}

// Buscador + Filtro por categoría en tiempo real
function filtrarProductos() {
    const texto = buscadorInput.value.trim().toLowerCase();
    const categoria = filtroCategoria.value;

    const filtrados = productosCatalogo.filter((prod) => {
        const coincideTexto =
            prod.title.toLowerCase().includes(texto) ||
            prod.description.toLowerCase().includes(texto) ||
            prod.categoriaES.toLowerCase().includes(texto);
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
                <span class="card-categoria">${producto.categoriaES}</span>
                <div class="card-img-wrapper">
                    <img src="${producto.image}" alt="${producto.title}" loading="lazy">
                </div>
                <h3>${producto.title}</h3>
                <p>${producto.description.slice(0, 75)}...</p>
            </div>
            <div class="card-footer">
                <span class="precio">$${formatearARS(producto.precioARS)}</span>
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

// 3. CARRITO DE COMPRAS Y PERSISTENCIA EN LOCALSTORAGE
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
                precioARS: producto.precioARS,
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

function calcularTotalARS() {
    return carrito.reduce((acum, item) => acum + item.precioARS * item.cantidad, 0);
}

function actualizarInterfazCarrito() {
    contenedorCarrito.innerHTML = "";

    if (carrito.length === 0) {
        contenedorCarrito.innerHTML = "<p class='carrito-vacio'>Tu carrito está vacío. ¡Agregá productos desde el catálogo!</p>";
        contadorCarrito.textContent = "0";
        totalCarrito.textContent = "0";
        return;
    }

    let totalUnidades = 0;

    carrito.forEach((item) => {
        const subtotal = item.precioARS * item.cantidad;
        totalUnidades += item.cantidad;

        const fila = document.createElement("div");
        fila.className = "carrito-item";
        fila.innerHTML = `
            <img src="${item.image}" alt="${item.title}">
            <div class="carrito-item-info">
                <h4>${item.title}</h4>
                <p>Unitario: $${formatearARS(item.precioARS)} &bull; <strong>Subtotal: $${formatearARS(subtotal)}</strong></p>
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
    totalCarrito.textContent = formatearARS(calcularTotalARS());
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

// 4. CHECKOUT / COMPRA FICTICIA CON TARJETA
btnFinalizar.addEventListener("click", () => {
    if (carrito.length === 0) {
        mensajeCarrito.textContent = "Agregá al menos un producto antes de finalizar la compra.";
        mensajeCarrito.style.color = "#ef4444";
        return;
    }

    mensajeCarrito.textContent = "";
    mensajeCheckout.textContent = "";
    checkoutMonto.textContent = formatearARS(calcularTotalARS());
    modalCheckout.hidden = false;
    inputTitular.focus();
});

function cerrarModalCheckout() {
    modalCheckout.hidden = true;
}

btnCerrarModal.addEventListener("click", cerrarModalCheckout);

modalCheckout.addEventListener("click", (e) => {
    if (e.target === modalCheckout) cerrarModalCheckout();
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modalCheckout.hidden) cerrarModalCheckout();
});

// Vista previa en vivo de la tarjeta mientras el usuario escribe
inputTitular.addEventListener("input", () => {
    previewTitular.textContent = inputTitular.value.trim().toUpperCase() || "NOMBRE Y APELLIDO";
});

inputNumero.addEventListener("input", (e) => {
    const soloDigitos = e.target.value.replace(/\D/g, "").slice(0, 16);
    const formateado = soloDigitos.replace(/(\d{4})(?=\d)/g, "$1 ");
    e.target.value = formateado;
    previewNumero.textContent = formateado || "•••• •••• •••• ••••";
});

inputVencimiento.addEventListener("input", (e) => {
    let valor = e.target.value.replace(/\D/g, "").slice(0, 4);
    if (valor.length >= 3) {
        valor = valor.slice(0, 2) + "/" + valor.slice(2);
    }
    e.target.value = valor;
    previewVencimiento.textContent = valor || "MM/AA";
});

inputCvv.addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/\D/g, "").slice(0, 4);
});

// Validación y procesamiento de la compra ficticia
formCheckout.addEventListener("submit", (e) => {
    e.preventDefault();

    const titular = inputTitular.value.trim();
    const numeroLimpio = inputNumero.value.replace(/\s/g, "");
    const vencimiento = inputVencimiento.value.trim();
    const cvv = inputCvv.value.trim();

    if (titular.length < 3) {
        mensajeCheckout.textContent = "Ingresá el nombre completo del titular.";
        mensajeCheckout.style.color = "#ef4444";
        return;
    }

    if (numeroLimpio.length !== 16) {
        mensajeCheckout.textContent = "El número de tarjeta debe tener 16 dígitos.";
        mensajeCheckout.style.color = "#ef4444";
        return;
    }

    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(vencimiento)) {
        mensajeCheckout.textContent = "Ingresá una fecha de vencimiento válida (MM/AA).";
        mensajeCheckout.style.color = "#ef4444";
        return;
    }

    if (cvv.length < 3) {
        mensajeCheckout.textContent = "El código CVV debe tener 3 o 4 dígitos.";
        mensajeCheckout.style.color = "#ef4444";
        return;
    }

    // Simulación de procesamiento de pago
    btnConfirmarPago.disabled = true;
    btnConfirmarPago.textContent = "Procesando pago...";
    mensajeCheckout.textContent = "Validando tarjeta con la entidad emisora...";
    mensajeCheckout.style.color = "#0284c7";

    setTimeout(() => {
        const numeroOrden = Math.floor(100000 + Math.random() * 900000);
        const totalPagado = formatearARS(calcularTotalARS());

        carrito = [];
        guardarCarrito();
        actualizarInterfazCarrito();

        formCheckout.reset();
        previewTitular.textContent = "NOMBRE Y APELLIDO";
        previewNumero.textContent = "•••• •••• •••• ••••";
        previewVencimiento.textContent = "MM/AA";

        btnConfirmarPago.disabled = false;
        btnConfirmarPago.textContent = "Confirmar Pago";
        cerrarModalCheckout();

        mensajeCarrito.textContent = `✅ ¡Pago aprobado! Orden #${numeroOrden} por $${totalPagado} ARS a nombre de ${titular}.`;
        mensajeCarrito.style.color = "#10b981";
        mostrarToast(`Compra #${numeroOrden} confirmada`);
    }, 1200);
});

// 5. VALIDACIÓN DEL FORMULARIO DE CONTACTO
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
