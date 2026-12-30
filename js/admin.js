const loginSection = document.getElementById("login-section");
const dashboardSection = document.getElementById("dashboard-section");
const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");
const productForm = document.getElementById("product-form");
const productsList = document.getElementById("admin-products-list");
const cancelEditBtn = document.getElementById("cancel-edit-btn");

// Elementos de Drag & Drop
const dropZone = document.getElementById("drop-zone");
const fileInput = document.getElementById("prod-image-file");
const imageUrlInput = document.getElementById("prod-image-url");
const dropZoneContent = document.getElementById("drop-zone-content");
const previewContainer = document.getElementById("preview-container");
const imagePreview = document.getElementById("prod-image-preview");
const fileNameLabel = document.getElementById("file-name-label");

let selectedFile = null;

document.addEventListener("DOMContentLoaded", () => {
    checkSession();
    setupDropZone();
    lucide.createIcons();
});

// Configurar zona de Arrastrar y Soltar (Drag & Drop)
function setupDropZone() {
    // Abrir selector de archivos al hacer clic
    dropZone.addEventListener("click", () => fileInput.click());

    // Cuando se elige un archivo desde el explorador
    fileInput.addEventListener("change", (e) => {
        if (e.target.files.length > 0) {
            handleFileSelect(e.target.files[0]);
        }
    });

    // Efecto visual al arrastrar encima
    ["dragenter", "dragover"].forEach(eventName => {
        dropZone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropZone.classList.add("border-[#E63946]", "bg-red-50");
        });
    });

    // Quitar efecto al salir o soltar
    ["dragleave", "drop"].forEach(eventName => {
        dropZone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropZone.classList.remove("border-[#E63946]", "bg-red-50");
        });
    });

    // Capturar archivo soltado
    dropZone.addEventListener("drop", (e) => {
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleFileSelect(files[0]);
        }
    });
}

function handleFileSelect(file) {
    if (!file.type.startsWith("image/")) {
        alert("Por favor, selecciona solo archivos de imagen (PNG, JPG, WEBP).");
        return;
    }
    selectedFile = file;
    imagePreview.src = URL.createObjectURL(file);
    fileNameLabel.textContent = file.name;
    dropZoneContent.classList.add("hidden");
    previewContainer.classList.remove("hidden");
    previewContainer.classList.add("flex");
}

function showExistingImagePreview(url) {
    imagePreview.src = url;
    fileNameLabel.textContent = "Imagen actual";
    dropZoneContent.classList.add("hidden");
    previewContainer.classList.remove("hidden");
    previewContainer.classList.add("flex");
}

function clearImagePreview() {
    selectedFile = null;
    fileInput.value = "";
    imageUrlInput.value = "";
    imagePreview.src = "";
    fileNameLabel.textContent = "";
    previewContainer.classList.add("hidden");
    previewContainer.classList.remove("flex");
    dropZoneContent.classList.remove("hidden");
}

// 1. Verificar si ya hay sesión iniciada
async function checkSession() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (session) {
        loginSection.classList.add("hidden");
        dashboardSection.classList.remove("hidden");
        loadAdminProducts();
        loadAdminOrders();
    } else {
        loginSection.classList.remove("hidden");
        dashboardSection.classList.add("hidden");
    }
}

// 2. Iniciar sesión
loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    loginError.classList.add("hidden");
    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-password").value;

    const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) {
        loginError.textContent = "Correo o contraseña incorrectos.";
        loginError.classList.remove("hidden");
        return;
    }
    checkSession();
});

// 3. Cerrar sesión
document.getElementById("logout-btn").addEventListener("click", async () => {
    await supabaseClient.auth.signOut();
    checkSession();
});

// 4. Cargar lista de productos
async function loadAdminProducts() {
    const { data, error } = await supabaseClient
        .from('products')
        .select('*')
        .order('id', { ascending: false });

    if (error) return console.error(error);

    productsList.innerHTML = data.map(p => `
        <tr class="hover:bg-gray-50">
            <td class="px-6 py-4 flex items-center gap-3">
                <img src="${p.image}" class="w-10 h-10 rounded-lg object-cover bg-gray-100">
                <div>
                    <span class="font-bold block">${p.name}</span>
                    ${p.description ? `<span class="text-xs text-gray-400 line-clamp-1">${p.description}</span>` : ""}
                </div>
            </td>
            <td class="px-6 py-4">${p.category}</td>
            <td class="px-6 py-4 font-bold text-[#E63946]">$${p.price.toLocaleString("es-CL")}</td>
            <td class="px-6 py-4 text-right space-x-2">
                <button onclick='editProduct(${JSON.stringify(p)})' class="text-blue-600 hover:underline font-medium">Editar</button>
                <button onclick="deleteProduct(${p.id})" class="text-red-600 hover:underline font-medium">Borrar</button>
            </td>
        </tr>
    `).join("");
}

// 5. Guardar (Crear o Editar) con subida de imagen a Supabase Storage
productForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const saveBtn = document.getElementById("save-btn");
    const originalText = saveBtn.textContent;
    saveBtn.disabled = true;
    saveBtn.textContent = "Guardando...";

    try {
        const id = document.getElementById("product-id").value;
        let imageUrl = imageUrlInput.value;

        // Si se arrastró o seleccionó una foto nueva, la subimos a Supabase Storage
        if (selectedFile) {
            const fileExt = selectedFile.name.split('.').pop();
            const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;

            const { error: uploadError } = await supabaseClient
                .storage
                .from('product-images')
                .upload(fileName, selectedFile);

            if (uploadError) throw uploadError;

            const { data: publicUrlData } = supabaseClient
                .storage
                .from('product-images')
                .getPublicUrl(fileName);

            imageUrl = publicUrlData.publicUrl;
        }

        if (!id && !imageUrl) {
            alert("Por favor, selecciona o arrastra una imagen para el producto.");
            return;
        }

        const productData = {
            name: document.getElementById("prod-name").value,
            category: document.getElementById("prod-category").value,
            price: parseInt(document.getElementById("prod-price").value),
            description: document.getElementById("prod-description").value.trim(), // <-- NUEVA LÍNEA
            image: imageUrl
        };

        if (id) {
            const { error } = await supabaseClient.from('products').update(productData).eq('id', id);
            if (error) throw error;
        } else {
            const { error } = await supabaseClient.from('products').insert([productData]);
            if (error) throw error;
        }

        resetForm();
        loadAdminProducts();
    } catch (err) {
        console.error("Error al guardar:", err);
        alert("Hubo un error al guardar el producto: " + err.message);
    } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = originalText;
    }
});

// 6. Rellenar formulario para editar
window.editProduct = (p) => {
    document.getElementById("form-title").textContent = "Editar Producto";
    document.getElementById("product-id").value = p.id;
    document.getElementById("prod-name").value = p.name;
    document.getElementById("prod-category").value = p.category;
    document.getElementById("prod-price").value = p.price;
    document.getElementById("prod-description").value = p.description || ""; // <-- NUEVA LÍNEA

    imageUrlInput.value = p.image;
    selectedFile = null;
    showExistingImagePreview(p.image);

    cancelEditBtn.classList.remove("hidden");
};

cancelEditBtn.addEventListener("click", resetForm);

function resetForm() {
    productForm.reset();
    document.getElementById("product-id").value = "";
    document.getElementById("form-title").textContent = "Agregar Producto";
    clearImagePreview();
    cancelEditBtn.classList.add("hidden");
}

// 7. Eliminar producto
window.deleteProduct = async (id) => {
    if (!confirm("¿Seguro que deseas eliminar este producto?")) return;
    await supabaseClient.from('products').delete().eq('id', id);
    loadAdminProducts();
};

// --- GESTIÓN DE ÓRDENES DE TALLER ---
const orderForm = document.getElementById("order-form");
const ordersList = document.getElementById("admin-orders-list");

async function loadAdminOrders() {
    if (!ordersList) return;
    const { data, error } = await supabaseClient
        .from('orders')
        .select('*')
        .order('id', { ascending: false });

    if (error) return console.error(error);

    ordersList.innerHTML = data.map(o => `
        <tr class="hover:bg-gray-50">
            <td class="px-6 py-4 font-black text-[#E63946]">${o.code}</td>
            <td class="px-6 py-4">
                <div class="font-bold">${o.bike_model}</div>
                <div class="text-xs text-gray-500">${o.client_name}</div>
            </td>
            <td class="px-6 py-4">
                <span class="px-2.5 py-1 rounded-full text-xs font-bold ${o.status === 'Lista para Retiro' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-800'}">
                    ${o.status}
                </span>
            </td>
            <td class="px-6 py-4 text-right space-x-2">
                <button onclick='editOrder(${JSON.stringify(o)})' class="text-blue-600 hover:underline font-medium">Editar</button>
                <button onclick="deleteOrder(${o.id})" class="text-red-600 hover:underline font-medium">Borrar</button>
            </td>
        </tr>
    `).join("");
}

if (orderForm) {
    orderForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const id = document.getElementById("order-id").value;
        const orderData = {
            code: document.getElementById("order-code").value.trim().toUpperCase(),
            client_name: document.getElementById("order-client").value.trim(),
            bike_model: document.getElementById("order-bike").value.trim(),
            status: document.getElementById("order-status").value,
            notes: document.getElementById("order-notes").value.trim()
        };

        const { error } = id
            ? await supabaseClient.from('orders').update(orderData).eq('id', id)
            : await supabaseClient.from('orders').insert([orderData]);

        if (error) {
            alert("Error al guardar la orden: " + error.message);
            return;
        }

        orderForm.reset();
        document.getElementById("order-id").value = "";
        loadAdminOrders();
    });
}

window.editOrder = (o) => {
    document.getElementById("order-id").value = o.id;
    document.getElementById("order-code").value = o.code;
    document.getElementById("order-client").value = o.client_name;
    document.getElementById("order-bike").value = o.bike_model;
    document.getElementById("order-status").value = o.status;
    document.getElementById("order-notes").value = o.notes || "";
};

window.deleteOrder = async (id) => {
    if (!confirm("¿Seguro que deseas eliminar esta orden?")) return;
    await supabaseClient.from('orders').delete().eq('id', id);
    loadAdminOrders();
};