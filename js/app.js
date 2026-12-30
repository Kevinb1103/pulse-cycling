let products = [];
let cart = [];
let activeCategory = "Todas";

// Elementos del DOM
const servicesGrid = document.getElementById("services-grid");
const productsGrid = document.getElementById("products-grid");
const categoryFilters = document.getElementById("category-filters");
const bookingServiceSelect = document.getElementById("booking-service");
const bookingForm = document.getElementById("booking-form");

const cartToggle = document.getElementById("cart-toggle");
const cartClose = document.getElementById("cart-close");
const cartOverlay = document.getElementById("cart-overlay");
const cartDrawer = document.getElementById("cart-drawer");
const cartItemsContainer = document.getElementById("cart-items");
const cartCount = document.getElementById("cart-count");
const cartTotal = document.getElementById("cart-total");
const checkoutBtn = document.getElementById("checkout-btn");

// Inicialización
document.addEventListener("DOMContentLoaded", async () => {
    // 1. Dibujamos los íconos de inmediato para que el carrito nunca desaparezca
    if (window.lucide) lucide.createIcons();

    renderServices();
    setupEventListeners();
    setupTracking();
    updateCartUI();
    await fetchProducts();

    if (window.lucide) lucide.createIcons();
});

// --- 1. SERVICIOS DE TALLER ---
function renderServices() {
    if (!servicesGrid || typeof SERVICES === "undefined") return;

    servicesGrid.innerHTML = SERVICES.map(service => `
        <div class="bg-[#F8F9FA] rounded-3xl p-8 border border-gray-200 hover:border-[#E63946] transition group flex flex-col justify-between">
            <div>
                <div class="w-12 h-12 rounded-2xl bg-[#111111] text-white group-hover:bg-[#E63946] transition flex items-center justify-center mb-6">
                    <i data-lucide="${service.icon || 'wrench'}" class="w-6 h-6"></i>
                </div>
                <h3 class="text-xl font-black mb-2">${service.name}</h3>
                <p class="text-gray-600 text-sm mb-6">${service.description}</p>
            </div>
            <div class="flex items-center justify-between pt-4 border-t border-gray-200">
                <span class="text-2xl font-black text-[#111111]">$${service.price.toLocaleString("es-CL")}</span>
                <a href="#contacto" class="text-sm font-bold text-[#E63946] hover:underline flex items-center gap-1">
                    Agendar <i data-lucide="arrow-right" class="w-4 h-4"></i>
                </a>
            </div>
        </div>
    `).join("");

    if (bookingServiceSelect) {
        bookingServiceSelect.innerHTML = SERVICES.map(s => `
            <option value="${s.name} ($${s.price.toLocaleString("es-CL")})">${s.name} - $${s.price.toLocaleString("es-CL")}</option>
        `).join("");
    }
}

// --- 2. PRODUCTOS DESDE SUPABASE ---
async function fetchProducts() {
    if (!productsGrid) return;

    productsGrid.innerHTML = `<p class="col-span-full text-center text-gray-500 py-8">Cargando productos...</p>`;

    const { data, error } = await supabaseClient
        .from('products')
        .select('*')
        .order('id', { ascending: false });

    if (error) {
        console.error("Error cargando productos:", error);
        productsGrid.innerHTML = `<p class="col-span-full text-center text-red-500 py-8">Error al cargar la tienda.</p>`;
        return;
    }

    products = data || [];
    renderCategoryFilters();
    renderProducts();
}

function renderCategoryFilters() {
    if (!categoryFilters) return;
    const categories = ["Todas", ...new Set(products.map(p => p.category))];

    categoryFilters.innerHTML = categories.map(cat => `
        <button
            onclick="filterByCategory('${cat}')"
            class="px-4 py-2 rounded-full text-sm font-bold transition ${
                activeCategory === cat
                    ? "bg-[#111111] text-white"
                    : "bg-white text-gray-600 border border-gray-200 hover:border-[#E63946]"
            }"
        >
            ${cat}
        </button>
    `).join("");
}

window.filterByCategory = (category) => {
    activeCategory = category;
    renderCategoryFilters();
    renderProducts();
};

function renderProducts() {
    if (!productsGrid) return;

    const filtered = activeCategory === "Todas"
        ? products
        : products.filter(p => p.category === activeCategory);

    if (filtered.length === 0) {
        productsGrid.innerHTML = `<p class="col-span-full text-center text-gray-500 py-8">No hay productos en esta categoría.</p>`;
        return;
    }

    productsGrid.innerHTML = filtered.map(p => `
        <div class="bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-lg transition flex flex-col">
            <div onclick="openProductModal(${p.id})" class="aspect-square bg-gray-100 overflow-hidden cursor-pointer">
                <img src="${p.image}" alt="${p.name}" class="w-full h-full object-cover hover:scale-105 transition duration-300">
            </div>
            <div class="p-5 flex-1 flex flex-col justify-between">
                <div>
                    <span class="text-[11px] font-bold uppercase tracking-wider text-[#E63946]">${p.category}</span>
                    <h3 onclick="openProductModal(${p.id})" class="font-bold text-lg leading-snug mt-1 mb-1 cursor-pointer hover:text-[#E63946] transition">${p.name}</h3>
                    ${p.description ? `<p class="text-sm text-gray-500 line-clamp-2 mb-3">${p.description}</p>` : `<div class="mb-3"></div>`}
                </div>
                <div class="flex items-center justify-between pt-3 border-t border-gray-100">
                    <span class="text-xl font-black">$${p.price.toLocaleString("es-CL")}</span>
                    <button
                        onclick="addToCart(${p.id})"
                        class="px-4 py-2 bg-[#111111] hover:bg-[#E63946] text-white text-xs font-bold rounded-xl transition flex items-center gap-1"
                    >
                        <i data-lucide="plus" class="w-4 h-4"></i> Agregar
                    </button>
                </div>
            </div>
        </div>
    `).join("");

    if (window.lucide) lucide.createIcons();
}

// --- MODAL DE DETALLE DE PRODUCTO ---
window.openProductModal = (productId) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    const modal = document.getElementById("product-modal");
    document.getElementById("modal-product-image").src = product.image;
    document.getElementById("modal-product-image").alt = product.name;
    document.getElementById("modal-product-category").textContent = product.category;
    document.getElementById("modal-product-name").textContent = product.name;
    document.getElementById("modal-product-description").textContent =
        product.description || "Sin descripción adicional.";
    document.getElementById("modal-product-price").textContent =
        `$${product.price.toLocaleString("es-CL")}`;

    const addBtn = document.getElementById("modal-add-to-cart-btn");
    addBtn.onclick = () => {
        addToCart(product.id);
        closeProductModal();
    };

    modal.classList.remove("hidden");
    if (window.lucide) lucide.createIcons();
};

function closeProductModal() {
    const modal = document.getElementById("product-modal");
    if (modal) modal.classList.add("hidden");
}
// --- 3. CARRITO DE COMPRAS ---
function setupEventListeners() {
    if (cartToggle) cartToggle.addEventListener("click", openCart);
    if (cartClose) cartClose.addEventListener("click", closeCart);
    if (cartOverlay) cartOverlay.addEventListener("click", closeCart);
    if (checkoutBtn) checkoutBtn.addEventListener("click", sendOrderWhatsApp);
    if (bookingForm) bookingForm.addEventListener("submit", sendBookingWhatsApp);
    const bookingEmailBtn = document.getElementById("booking-email-btn");
    if (bookingEmailBtn) bookingEmailBtn.addEventListener("click", sendBookingEmail);
    const modalClose = document.getElementById("product-modal-close");
    const modalOverlay = document.getElementById("product-modal-overlay");
    if (modalClose) modalClose.addEventListener("click", closeProductModal);
    if (modalOverlay) modalOverlay.addEventListener("click", closeProductModal);
}

function openCart() {
    cartOverlay.classList.remove("hidden");
    cartDrawer.classList.remove("translate-x-full");
}

function closeCart() {
    cartOverlay.classList.add("hidden");
    cartDrawer.classList.add("translate-x-full");
}

window.addToCart = (productId) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    const existing = cart.find(item => item.id === productId);
    if (existing) {
        existing.qty += 1;
    } else {
        cart.push({ ...product, qty: 1 });
    }

    updateCartUI();
    openCart();
};

window.changeQty = (productId, delta) => {
    const item = cart.find(i => i.id === productId);
    if (!item) return;

    item.qty += delta;
    if (item.qty <= 0) {
        cart = cart.filter(i => i.id !== productId);
    }

    updateCartUI();
};

function updateCartUI() {
    const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
    const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);

    if (cartCount) cartCount.textContent = totalItems;
    if (cartTotal) cartTotal.textContent = `$${totalPrice.toLocaleString("es-CL")}`;
    if (checkoutBtn) checkoutBtn.disabled = cart.length === 0;

    if (!cartItemsContainer) return;

    if (cart.length === 0) {
        cartItemsContainer.innerHTML = `<p class="text-center text-gray-400 py-10">Tu carrito está vacío.</p>`;
        return;
    }

    cartItemsContainer.innerHTML = cart.map(item => `
        <div class="flex items-center gap-4 bg-gray-50 p-3 rounded-xl border border-gray-100">
            <img src="${item.image}" alt="${item.name}" class="w-16 h-16 rounded-lg object-cover bg-white">
            <div class="flex-1 min-w-0">
                <h4 class="font-bold text-sm truncate">${item.name}</h4>
                <p class="text-sm font-black text-[#E63946]">$${(item.price * item.qty).toLocaleString("es-CL")}</p>
            </div>
            <div class="flex items-center gap-2">
                <button onclick="changeQty(${item.id}, -1)" class="w-7 h-7 rounded-lg bg-white border border-gray-200 font-bold hover:bg-gray-100">-</button>
                <span class="text-sm font-bold w-4 text-center">${item.qty}</span>
                <button onclick="changeQty(${item.id}, 1)" class="w-7 h-7 rounded-lg bg-white border border-gray-200 font-bold hover:bg-gray-100">+</button>
            </div>
        </div>
    `).join("");
}

function sendOrderWhatsApp() {
    if (cart.length === 0) return;

    const phone = (typeof STORE_CONFIG !== "undefined" && STORE_CONFIG.whatsapp)
        ? STORE_CONFIG.whatsapp
        : "56912345678";

    let message = "Hola Pulse Cycling! Quiero realizar el siguiente pedido:\n\n";
    cart.forEach(item => {
        message += `- ${item.qty}x ${item.name} ($${(item.price * item.qty).toLocaleString("es-CL")})\n`;
    });

    const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    message += `\nTotal estimado: $${total.toLocaleString("es-CL")}`;

    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, "_blank");
}

function sendBookingWhatsApp(e) {
    e.preventDefault();
    const phone = (typeof STORE_CONFIG !== "undefined" && STORE_CONFIG.whatsapp)
        ? STORE_CONFIG.whatsapp
        : "56912345678";

    const name = document.getElementById("booking-name").value;
    const bike = document.getElementById("booking-bike").value;
    const service = document.getElementById("booking-service").value;
    const notes = document.getElementById("booking-notes").value;

    let message = `Hola Pulse Cycling! Quiero agendar una hora en taller:\n\n`;
    message += `Nombre: ${name}\n`;
    message += `Bicicleta: ${bike}\n`;
    message += `Servicio: ${service}\n`;
    if (notes) message += `Comentarios: ${notes}\n`;

    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, "_blank");
}

function sendBookingEmail() {
    const form = document.getElementById("booking-form");
    // Validamos que los campos obligatorios (Nombre, etc.) estén llenos
    if (!form.reportValidity()) return;

    const email = (typeof STORE_CONFIG !== "undefined" && STORE_CONFIG.email)
        ? STORE_CONFIG.email
        : "soporte@pulsecycling.cl";

    const name = document.getElementById("booking-name").value;
    const bike = document.getElementById("booking-bike").value;
    const service = document.getElementById("booking-service").value;
    const notes = document.getElementById("booking-notes").value;

    const subject = `Solicitud de hora en taller - ${name}`;
    let body = `Hola Pulse Cycling!\nQuiero agendar una hora en taller:\n\n`;
    body += `Nombre: ${name}\n`;
    body += `Bicicleta: ${bike}\n`;
    body += `Servicio: ${service}\n`;
    if (notes) body += `Comentarios: ${notes}\n`;

    window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

// --- 4. SEGUIMIENTO DE BICICLETA EN TALLER ---
function setupTracking() {
    const form = document.getElementById("tracking-form");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const input = document.getElementById("tracking-code-input");
        const resultBox = document.getElementById("tracking-result");
        const code = input.value.trim().toUpperCase();

        resultBox.classList.remove("hidden");
        resultBox.innerHTML = `<p class="text-center text-gray-500">Buscando orden <b>${code}</b>...</p>`;

        const { data, error } = await supabaseClient
            .from('orders')
            .select('*')
            .eq('code', code)
            .maybeSingle();

        if (error || !data) {
            resultBox.innerHTML = `
                <div class="text-center py-4">
                    <p class="text-red-600 font-bold mb-1">No encontramos la orden "${code}"</p>
                    <p class="text-sm text-gray-500">Revisa que el código esté bien escrito o escríbenos por WhatsApp.</p>
                </div>
            `;
            return;
        }

        const steps = ["Recibida", "En Diagnóstico", "Esperando Repuesto", "Lista para Retiro"];
        const currentIndex = steps.indexOf(data.status);

        const stepsHTML = steps.map((step, idx) => {
            const active = idx <= currentIndex;
            return `
                <div class="flex flex-col items-center flex-1 text-center">
                    <div class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold mb-2 ${active ? 'bg-[#E63946] text-white' : 'bg-gray-200 text-gray-500'}">
                        ${idx + 1}
                    </div>
                    <span class="text-[11px] font-bold ${active ? 'text-[#111111]' : 'text-gray-400'}">${step}</span>
                </div>
            `;
        }).join("");

        resultBox.innerHTML = `
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-6 border-b border-gray-200">
                <div>
                    <span class="text-xs font-bold uppercase tracking-wider text-gray-500">Orden ${data.code}</span>
                    <h3 class="text-xl font-black">${data.bike_model}</h3>
                    <p class="text-sm text-gray-600">Cliente: ${data.client_name}</p>
                </div>
                <span class="inline-block px-3 py-1 rounded-full text-xs font-bold ${data.status === 'Lista para Retiro' ? 'bg-green-100 text-green-700' : 'bg-[#E63946]/10 text-[#E63946]'}">
                    ${data.status}
                </span>
            </div>

            <div class="flex items-start justify-between gap-2 mb-6">
                ${stepsHTML}
            </div>

            ${data.notes ? `
                <div class="bg-white border border-gray-200 rounded-xl p-4 text-sm text-gray-700">
                    <span class="font-bold text-[#111111] block mb-1">Notas del mecánico:</span>
                    ${data.notes}
                </div>
            ` : ''}
        `;
    });
}
