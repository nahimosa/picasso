/* ==========================================================================
   JOYERÍA PICASSO — FORMULARIO DE PEDIDOS ESPECIALES TAXCO (ANTICIPO 50%)
   ========================================================================== */

import { buildWhatsAppUrl } from './config.js';
import { trackEvent } from './analytics.js';

export function initCustomOrdersForm() {
  const form = document.getElementById('custom-order-form');
  if (!form) return;

  const feedbackEl = document.getElementById('co-feedback');

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const name = document.getElementById('co-name').value.trim();
    const whatsapp = document.getElementById('co-whatsapp').value.trim();
    const pieceType = document.getElementById('co-type').value;
    const budget = document.getElementById('co-budget').value;
    const desiredDate = document.getElementById('co-date').value || 'Sin fecha fija';
    const notes = document.getElementById('co-notes').value.trim();
    const privacyOk = document.getElementById('co-privacy').checked;

    if (!name || whatsapp.length < 8 || !notes) {
      feedbackEl.textContent = 'Por favor completa tu nombre, WhatsApp y descripción de la pieza.';
      feedbackEl.hidden = false;
      return;
    }

    if (!privacyOk) {
      feedbackEl.textContent =
        'Debes aceptar el Aviso de Privacidad (LFPDPPP) antes de enviar tu solicitud.';
      feedbackEl.hidden = false;
      return;
    }

    feedbackEl.hidden = true;

    const message = [
      'Hola Joyería Picasso, solicito cotización de Pedido Especial en Taxco (Plata Ley .925):',
      `Nombre: ${name}`,
      `WhatsApp: ${whatsapp}`,
      `Tipo de pieza: ${pieceType}`,
      `Presupuesto aproximado: ${budget}`,
      `Fecha deseada: ${desiredDate}`,
      `Detalles / talla / referencia: ${notes}`,
      '',
      'Entiendo que la confirmación se realiza con 50% de anticipo tras cotizar gramaje y tiempo de taller.',
    ].join('\n');

    trackEvent('CustomOrderLead', { pieceType, budget });
    window.open(buildWhatsAppUrl(message), '_blank', 'noopener,noreferrer');
  });
}
