// Configuración del negocio
const STORE_CONFIG = {
    storeName: "Pulse Cycling",
    whatsapp: "56973157309",
    whatsappDisplay: "+56 9 7315 7309",
    email: "pulsecycling89@gmail.com"
};


// Lista de servicios de taller
const SERVICES = [
    {
        id: "serv-1",
        name: "Mantención Básica",
        price: 35000,
        description: "Regulación de cambios y frenos, lubricación de transmisión, chequeo de torque y presión de neumáticos.",
        icon: "wrench"
    },
    {
        id: "serv-2",
        name: "Mantención Full Ruta / TT",
        price: 65000,
        description: "Desarme completo, lavado ultrasónico de transmisión, engrase de rodamientos (motor, dirección, mazas) y centrado de ruedas.",
        icon: "settings",
        featured: true
    },
    {
        id: "serv-3",
        name: "Ajuste & Puesta a Punto",
        price: 25000,
        description: "Instalación de accesorios, cinta de manillar, sangrado de frenos hidráulicos o ajuste de cambios electrónicos (Di2 / AXS).",
        icon: "gauge"
    }
];

// Lista de productos de la tienda
const PRODUCTS = [
    {
        id: 1,
        name: "Cadena Shimano Ultegra 11v",
        category: "Componentes",
        price: 45990,
        image: "https://images.unsplash.com/photo-1532298229144-0ec0c57515c7?auto=format&fit=crop&q=80&w=600"
    },
    {
        id: 2,
        name: "Gel Energético Isotónico (Pack x6)",
        category: "Nutrición",
        price: 15990,
        image: "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&q=80&w=600"
    },
    {
        id: 3,
        name: "Cinta de Manillar Pro Grip",
        category: "Accesorios",
        price: 22000,
        image: "https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&q=80&w=600"
    },
    {
        id: 4,
        name: "Neumático Ruta 700x28c Folding",
        category: "Componentes",
        price: 54990,
        image: "https://images.unsplash.com/photo-1507035895480-2b3156c31fc8?auto=format&fit=crop&q=80&w=600"
    }
];