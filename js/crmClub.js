/* ==========================================================================
   JOYERÍA PICASSO — CLUB DE FECHAS ESPECIALES (CAPTURA CRM LIGERA)
   ========================================================================== */

import { SITE_CONFIG } from './config.js';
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

    try {
      const records = JSON.parse(localStorage.getItem(SITE_CONFIG.storageKeys.crmClub) || '[]');
      records.push({
        name,
        contact,
        occasion,
        date,
        createdAt: new Date().toISOString(),
      });
      localStorage.setItem(SITE_CONFIG.storageKeys.crmClub, JSON.stringify(records));
    } catch {
      // Continuar sin bloquear confirmación al usuario
    }

    trackEvent('ClubDateRegistered', { occasion });
    successEl.textContent = `Listo, ${name}. Registramos tu recordatorio (${occasion} · ${date}) en nuestro Club de Fechas Especiales.`;
    successEl.hidden = false;
    form.reset();
  });
}
