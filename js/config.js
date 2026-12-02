/* ==========================================================================
   JOYERÍA PICASSO — CONFIGURACIÓN CENTRALIZADA DEL NEGOCIO
   Fuente única de verdad (WhatsApp, SPEI, Mercado Pago, Umbrales de Margen)
   ========================================================================== */

export const SITE_CONFIG = {
  brandName: 'Joyería Picasso',
  legalName: 'Joyería Picasso Cuernavaca',
  handleInstagram: '@joyeria.picasso',
  instagramUrl: 'https://www.instagram.com/joyeria.picasso/',
  facebookUrl: 'https://www.facebook.com/joyeriapicasso.cuernavaca/',

  // Actualizar aquí el número real de WhatsApp Business (sin + ni espacios)
  whatsappNumber: '+52 1 777 883 9323',
  whatsappDisplay: '+52 1 777 883 9323',
  contactEmail: 'contacto@joyeriapicasso.mx',
  cityRegion: 'Cuernavaca, Morelos (cobertura en Jiutepec y Temixco)',
  slaResponseText: 'Atención humana 1 a 1 · Tiempo de respuesta menor a 2 horas hábiles',
  businessHours: 'Lunes a sábado · 10:00 a 19:00 h (Tiempo del Centro)',

  // Reglas financieras y de margen bruto (>= 30% piso, >= 32% envío gratis)
  currency: 'MXN',
  locale: 'es-MX',
  freeLocalShippingThresholdMXN: 950,
  standardLocalDeliveryFeeMXN: 65,
  madeToOrderDepositRate: 0.5, // 50% de anticipo para piezas bajo pedido de Taxco
  speiSavingsNote: 'Transferencia SPEI recomendada: sin comisiones bancarias y confirmación directa.',

  // Datos bancarios para transferencia SPEI (actualizar con cuenta real antes de producción)
  speiDetails: {
    bank: 'STP / Banco Receptor (Configurar)',
    beneficiary: 'Joyería Picasso Cuernavaca',
    clabe: '646180110400000000',
    clabeFormatted: '6461 8011 0400 0000 00',
  },

  // Enlace base de cobro Mercado Pago (tarjetas, Apple Pay, Google Pay)
  mercadoPagoCheckoutUrl: 'https://link.mercadopago.com.mx/',

  // Puntos públicos y seguros de entrega presencial en Cuernavaca y zona conurbada
  safePickupPoints: [
    {
      id: 'averanda',
      name: 'Plaza Averanda (Zona Galerías / Acceso principal)',
      schedule: 'Lunes a sábado · 11:30 a 18:30 h',
      zone: 'Cuernavaca Norte',
    },
    {
      id: 'galerias',
      name: 'Galerías Cuernavaca (Atrio central · Zona con vigilancia)',
      schedule: 'Lunes a sábado · 12:00 a 18:30 h',
      zone: 'Cuernavaca Centro-Norte',
    },
    {
      id: 'centro-cortes',
      name: 'Centro Histórico de Cuernavaca (Plaza de Armas / Las Plazas)',
      schedule: 'Martes a sábado · 11:00 a 17:30 h',
      zone: 'Cuernavaca Centro',
    },
    {
      id: 'domicilio-local',
      name: 'Envío local programado a domicilio (Cuernavaca, Jiutepec o Temixco)',
      schedule: 'Ventana segura acordada previa confirmación',
      zone: 'Área Conurbada',
    },
  ],

  // Mensajes rotativos sobrios de la barra superior (sin emojis)
  announcementMessages: [
    'Plata Ley .925 de Taxco · Entregas en Cuernavaca',
    'Envío local gratis en Cuernavaca desde $950 MXN',
    'Catálogo desde $430 MXN · SPEI o Mercado Pago',
    'Pedidos Taxco con 50% anticipo · SLA < 2 h',
  ],

  // Endpoint opcional para webhooks de CRM / automatización (si queda vacío usa persistencia local + concierge)
  crmWebhookUrl: '',

  // Claves de persistencia localStorage / sessionStorage
  storageKeys: {
    cart: 'picasso_cart_v1',
    wishlist: 'picasso_wishlist_v1',
    crmClub: 'picasso_crm_club_v1',
    analytics: 'picasso_analytics_log_v1',
    introSeen: 'picasso_intro_seen',
  },
};

/**
 * Construye un enlace oficial de WhatsApp Business con texto codificado de forma segura.
 * @param {string} message
 * @returns {string}
 */
export function buildWhatsAppUrl(message) {
  const cleanNumber = String(SITE_CONFIG.whatsappNumber).replace(/\D/g, '');
  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;
}

/**
 * Formatea precios totales en Pesos Mexicanos (MXN) cumpliendo LFPC Art. 32.
 * @param {number} amount
 * @returns {string}
 */
export function formatMXN(amount) {
  const formatted = new Intl.NumberFormat(SITE_CONFIG.locale, {
    style: 'currency',
    currency: SITE_CONFIG.currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
  return `${formatted} MXN`;
}
