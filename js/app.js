// Estado global
let cart = [];
let activeCategory = "Todos";
let products = []; // Se llena desde Supabase

// Formatear dinero en Pesos Chilenos (CLP)
const formatCLP = (amount) => {
    return "$" + amount.toLocaleString("es-CL");
};

// Inicialización cuando carga el DOM
document.addEventListener("DOMContentLoaded", async () => {
    renderServices();
    setupEventListeners();
    setupTracking();
    await fetchProducts(); // Cargamos productos reales desde la nube
    lucide.createIcons();
});

// 1. Traer productos desde Supabase
async function fetchProducts() {
    const grid = document.getElementById("products-grid");
    grid.innerHTML = `<p class="col-span-full text-center text-gray-500 py-8">Cargando productos...</p>`;

    const { data, error } = await supabaseClient
        .from('products')
        .select('*')
        .order('id', { ascending: false });

    if (error) {
        console.error("Error cargando productos:", error);
        grid.innerHTML = `<p class="col-span-full text-center text-red-500 py-8">Error al cargar la tienda.</p>`;
        return;
    }

    products = data;
    renderFilters();
    renderProducts();
}

// 2. Renderizar Servicios (vienen de js/data.js)
function renderServices() {
    const grid = document.getElementById("services-grid");
    const select = document.getElementById("booking-service");

    grid.innerHTML = SERVICES.map(service => `
        <div class="p-8 rounded-2xl border ${service.featured ? 'border-[#E63946] bg-[#111111] text-white shadow-xl' : 'border-gray-200 bg-white text-[#111111]'} flex flex-col transition hover:-translate-y-1">
            <div class="w-12 h-12 rounded-xl flex items-center justify-center mb-6 ${service.featured ? 'bg-[#E63946] text-white' : 'bg-gray-100 text-[#E63946]'}">
                <i data-lucide="${service.icon}" class="w-6 h-6"></i>
            </div>
            <h3 class="text-xl font-bold mb-2">${service.name}</h3>
            <p class="${service.featured ? 'text-gray-300' : 'text-gray-600'} text-sm mb-6 flex-1">${service.description}</p>
            <div class="flex items-end justify-between mt-auto pt-4 border-t ${service.featured ? 'border-white/10' : 'border-gray-100'}">
                <div>
                    <span class="text-xs uppercase tracking-wider ${service.featured ? 'text-gray-400' : 'text-gray-500'}">Desde</span>
                    <p class="text-2xl font-black">${formatCLP(service.price)}</p>
                </div>
                <button onclick="selectServiceForBooking('${service.name}')" class="px-4 py-2 rounded-lg text-sm font-bold transition ${service.featured ? 'bg-white text-[#111111] hover:bg-gray-200' : 'bg-[#111111] text-white hover:bg-[#E63946]'}">
                    Agendar
                </button>
            </div>
        </div>
    `).join("");

    select.innerHTML = SERVICES.map(s => `<option value="${s.name}">${s.name} (${formatCLP(s.price)})</option>`).join("");
}

// Preseleccionar servicio y hacer scroll al formulario
function selectServiceForBooking(serviceName) {
    document.getElementById("booking-service").value = serviceName;
    document.getElementById("contacto").scrollIntoView({ behavior: "smooth" });
}

// 3. Renderizar Filtros de Categoría
function renderFilters() {
    const categories = ["Todos", ...new Set(products.map(p => p.category))];
    const container = document.getElementById("category-filters");

    container.innerHTML = categories.map(cat => `
        <button onclick="filterProducts('${cat}')" 
            class="px-4 py-2 rounded-full text-sm font-bold transition ${activeCategory === cat ? 'bg-[#111111] text-white' : 'bg-white text-gray-600 hover:bg-gray-200 border border-gray-200'}">
            ${cat}
        </button>
    `).join("");
}

function filterProducts(category) {
    activeCategory = category;
    renderFilters();
    renderProducts();
}

// 4. Renderizar Productos
function renderProducts() {
    const grid = document.getElementById("products-grid");
    const filtered = activeCategory === "Todos" 
        ? products 
        : products.filter(p => p.category === activeCategory);

    if (filtered.length === 0) {
        grid.innerHTML = `<p class="col-span-full text-center text-gray-500 py-8">No hay productos en esta categoría aún.</p>`;
        return;
    }

    grid.innerHTML = filtered.map(product => `
        <div class="bg-white rounded-2xl border border-gray-200 overflow-hidden flex flex-col group transition hover:shadow-lg">
            <div class="h-48 overflow-hidden bg-gray-100 relative">
                <img src="${product.image}" alt="${product.name}" class="w-full h-full object-cover group-hover:scale-105 transition duration-300">
                <span class="absolute top-3 left-3 bg-[#111111]/80 backdrop-blur-sm text-white text-[10px] font-bold uppercase px-2.5 py-1 rounded-full">
                    ${product.category}
                </span>
            </div>
            <div class="p-5 flex-1 flex flex-col">
                <h3 class="font-bold text-gray-900 mb-1 leading-snug">${product.name}</h3>
                <p class="text-xl font-black text-[#E63946] mb-4 mt-auto">${formatCLP(product.price)}</p>
                <button onclick="addToCart(${product.id})" class="w-full py-2.5 bg-[#111111] hover:bg-[#E63946] text-white text-sm font-bold rounded-xl transition flex items-center justify-center gap-2">
                    <i data-lucide="plus" class="w-4 h-4"></i>
                    Agregar
                </button>
            </div>
        </div>
    `).join("");

    lucide.createIcons();
}

// 5. Lógica del Carrito
function addToCart(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    const existing = cart.find(item => item.id === productId);

    if (existing) {
        existing.qty++;
    } else {
        cart.push({ ...product, qty: 1 });
    }

    updateCartUI();
    openCart();
}

function updateQty(productId, delta) {
    const item = cart.find(i => i.id === productId);
    if (!item) return;

    item.qty += delta;
    if (item.qty <= 0) {
        cart = cart.filter(i => i.id !== productId);
    }
    updateCartUI();
}

function updateCartUI() {
    const countEl = document.getElementById("cart-count");
    const itemsEl = document.getElementById("cart-items");
    const totalEl = document.getElementById("cart-total");
    const checkoutBtn = document.getElementById("checkout-btn");

    const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
    const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);

    countEl.textContent = totalQty;
    totalEl.textContent = formatCLP(totalPrice);
    checkoutBtn.disabled = cart.length === 0;

    if (cart.length === 0) {
        itemsEl.innerHTML = `
            <div class="text-center text-gray-400 py-12">
                <i data-lucide="shopping-cart" class="w-12 h-12 mx-auto mb-3 opacity-30"></i>
                <p>Tu carrito está vacío</p>
            </div>
        `;
    } else {
        itemsEl.innerHTML = cart.map(item => `
            <div class="flex items-center gap-4 bg-gray-50 p-3 rounded-xl border border-gray-100">
                <img src="${item.image}" alt="${item.name}" class="w-16 h-16 object-cover rounded-lg">
                <div class="flex-1">
                    <h4 class="text-sm font-bold leading-tight">${item.name}</h4>
                    <p class="text-sm font-black text-[#E63946]">${formatCLP(item.price * item.qty)}</p>
                </div>
                <div class="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-2 py-1">
                    <button onclick="updateQty(${item.id}, -1)" class="text-gray-500 hover:text-black font-bold px-1">-</button>
                    <span class="text-sm font-bold w-4 text-center">${item.qty}</span>
                    <button onclick="updateQty(${item.id}, 1)" class="text-gray-500 hover:text-black font-bold px-1">+</button>
                </div>
            </div>
        `).join("");
    }
    lucide.createIcons();
}

// 6. Eventos y WhatsApp
function openCart() {
    document.getElementById("cart-overlay").classList.remove("hidden");
    document.getElementById("cart-drawer").classList.remove("translate-x-full");
}

function closeCart() {
    document.getElementById("cart-overlay").classList.add("hidden");
    document.getElementById("cart-drawer").classList.add("translate-x-full");
}

function setupEventListeners() {
    document.getElementById("cart-toggle").addEventListener("click", openCart);
    document.getElementById("cart-close").addEventListener("click", closeCart);
    document.getElementById("cart-overlay").addEventListener("click", closeCart);

    // Finalizar compra por WhatsApp
    document.getElementById("checkout-btn").addEventListener("click", () => {
        if (cart.length === 0) return;
        let msg = `Hola *${CONFIG.storeName}*, quiero realizar el siguiente pedido:\n\n`;
        cart.forEach(item => {
            msg += `- ${item.qty}x ${item.name} (${formatCLP(item.price * item.qty)})\n`;
        });
        const total = cart.reduce((sum, i) => sum + (i.price * i.qty), 0);
        msg += `\n*Total estimado: ${formatCLP(total)}*`;

        window.open(`https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(msg)}`, "_blank");
    });

    // Formulario de agendamiento
    document.getElementById("booking-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const name = document.getElementById("booking-name").value;
        const bike = document.getElementById("booking-bike").value;
        const service = document.getElementById("booking-service").value;
        const notes = document.getElementById("booking-notes").value;

        let msg = `Hola *${CONFIG.storeName}*, quiero agendar un servicio:\n\n`;
        msg += `*Nombre:* ${name}\n`;
        msg += `*Bicicleta:* ${bike}\n`;
        msg += `*Servicio:* ${service}\n`;
        if (notes) msg += `*Comentarios:* ${notes}\n`;

        window.open(`https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(msg)}`, "_blank");
    });

    // --- SEGUIMIENTO DE BICICLETA EN TALLER ---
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

        // Pasos de progreso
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
}