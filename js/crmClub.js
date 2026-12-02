/* ==========================================================================
   JOYERÍA PICASSO — CLUB DE FECHAS ESPECIALES (CAPTURA CRM LIGERA)
   ========================================================================== */

import { SITE_CONFIG, buildWhatsAppUrl } from './config.js';
import { trackEvent } from './analytics.js';

export function initCrmClubForm() {
  const form = document.getElementById('crm-club-form');
  if (!form) return;

  const feedbackEl = document.getElementById('club-feedback');
  const successEl = document.getElementById('club-success');

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const name = document.getElementById('club-name').value.trim();
    const contact = document.getElementById('club-contact').value.trim();
    const occasion = document.getElementById('club-occasion').value;
    const date = document.getElementById('club-date').value;
    const privacyOk = document.getElementById('club-privacy').checked;

    successEl.hidden = true;

    if (!name || contact.length < 5 || !date) {
      feedbackEl.textContent = 'Por favor ingresa tu nombre, medio de contacto y fecha a recordar.';
      feedbackEl.hidden = false;
      return;
    }

    if (!privacyOk) {
      feedbackEl.textContent =
        'Marca la casilla de autorización del Aviso de Privacidad para guardar tu recordatorio.';
      feedbackEl.hidden = false;
      return;
    }

    feedbackEl.hidden = true;

    const record = {
      name,
      contact,
      occasion,
      date,
      createdAt: new Date().toISOString(),
    };

    try {
      const records = JSON.parse(localStorage.getItem(SITE_CONFIG.storageKeys.crmClub) || '[]');
      records.push(record);
      localStorage.setItem(SITE_CONFIG.storageKeys.crmClub, JSON.stringify(records));
    } catch {
      // Continuar sin bloquear confirmación al usuario
    }

    if (SITE_CONFIG.crmWebhookUrl) {
      fetch(SITE_CONFIG.crmWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record),
        keepalive: true,
      }).catch(() => {});
    }

    const waConciergeUrl = buildWhatsAppUrl(
      `Hola Joyería Picasso, registré mi fecha en el Club de Fechas Especiales: ${occasion} el ${date}. Mi nombre es ${name} (${contact}).`
    );

    trackEvent('ClubDateRegistered', { occasion });
    successEl.innerHTML = '';
    const msgSpan = document.createElement('span');
    msgSpan.textContent = `Listo, ${name}. Registramos tu recordatorio (${occasion} · ${date}) en nuestro Club de Fechas Especiales. `;
    const link = document.createElement('a');
    link.href = waConciergeUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.className = 'text-link';
    link.textContent = 'Confirmar también por WhatsApp';
    successEl.append(msgSpan, link);
    successEl.hidden = false;
    form.reset();
  });
}
