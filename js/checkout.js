/* ==========================================================================
   JOYERÍA PICASSO — CHECKOUT HÍBRIDO SIN FRICCIÓN (SPEI / MP / WHATSAPP)
   ========================================================================== */

import { SITE_CONFIG, buildWhatsAppUrl, formatMXN } from './config.js';
import { setCheckoutView } from './cart.js';
import { trackEvent } from './analytics.js';

function generateOrderFolio() {
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `PIC-2026-${randomPart}`;
}

/**
 * Renderiza los 3 bloques del checkout híbrido dentro del drawer de bolsa.
 */
export function renderHybridCheckout(snapshot, bodyEl, footerEl, onShowToast) {
  const folio = generateOrderFolio();
  let selectedPointId = SITE_CONFIG.safePickupPoints[0].id;
  let selectedPayment = 'spei';

  const getShippingCost = () => {
    if (selectedPointId !== 'domicilio-local') return 0;
    return snapshot.freeShippingUnlocked ? 0 : SITE_CONFIG.standardLocalDeliveryFeeMXN;
  };

  const pickupOptionsHtml = SITE_CONFIG.safePickupPoints
    .map(
      (pt, index) => `
      <label class="radio-card ${index === 0 ? 'is-selected' : ''}" data-point-card="${pt.id}">
        <input type="radio" name="pickupPoint" value="${pt.id}" ${index === 0 ? 'checked' : ''} style="margin-top: 3px; accent-color: var(--color-burgundy);" />
        <div>
          <strong style="display: block; font-size: 0.8rem;">${pt.name}</strong>
          <span style="font-size: 0.72rem; color: var(--color-muted);">${pt.schedule}</span>
        </div>
      </label>
    `
    )
    .join('');

  bodyEl.innerHTML = `
    <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem;">
      <button type="button" id="back-to-cart-btn" class="btn-link" style="min-height: auto;">
        Volver a tu bolsa
      </button>
      <span class="badge">Folio ${folio}</span>
    </div>

    <form id="hybrid-checkout-form" style="display: flex; flex-direction: column; gap: 1rem;" novalidate>
      <!-- BLOQUE 1: ENTREGA SEGURA EN CUERNAVACA -->
      <div>
        <p class="eyebrow" style="margin-bottom: 0.5rem;">1. Entrega en Cuernavaca / Zona Conurbada</p>
        <div style="display: flex; flex-direction: column; gap: 0.5rem;">
          ${pickupOptionsHtml}
        </div>
      </div>

      <div id="home-address-wrap" class="field" hidden>
        <label for="co-home-address" class="field__label">Colonia y calle (Cuernavaca / Jiutepec / Temixco)</label>
        <input id="co-home-address" type="text" class="field__input" placeholder="Ej. Col. Vista Hermosa, calle y referencia" />
      </div>

      <div class="form-grid-2">
        <div class="field">
          <label for="co-delivery-date" class="field__label">Fecha preferida</label>
          <input id="co-delivery-date" type="date" class="field__input" required />
        </div>
        <div class="field">
          <label for="co-delivery-window" class="field__label">Ventana segura</label>
          <select id="co-delivery-window" class="field__select">
            <option value="11:30 – 13:30 h">11:30 – 13:30 h</option>
            <option value="13:30 – 16:00 h">13:30 – 16:00 h</option>
            <option value="16:00 – 18:30 h">16:00 – 18:30 h</option>
          </select>
        </div>
      </div>

      <div class="form-grid-2">
        <div class="field">
          <label for="co-customer-name" class="field__label">Nombre completo</label>
          <input id="co-customer-name" type="text" class="field__input" required placeholder="Tu nombre" />
        </div>
        <div class="field">
          <label for="co-customer-phone" class="field__label">Tu WhatsApp</label>
          <input id="co-customer-phone" type="tel" class="field__input" required placeholder="777 000 0000" />
        </div>
      </div>

      <!-- BLOQUE 2: MÉTODO DE PAGO -->
      <div class="checkout-block">
        <p class="eyebrow">2. Método de pago</p>

        <label class="radio-card is-selected" data-pay-card="spei">
          <input type="radio" name="payMethod" value="spei" checked style="margin-top: 3px; accent-color: var(--color-burgundy);" />
          <div>
            <strong style="display: block; font-size: 0.8rem;">Transferencia SPEI (Recomendado)</strong>
            <span style="font-size: 0.72rem; color: var(--color-muted);">${SITE_CONFIG.speiSavingsNote}</span>
          </div>
        </label>

        <label class="radio-card" data-pay-card="mercadopago">
          <input type="radio" name="payMethod" value="mercadopago" style="margin-top: 3px; accent-color: var(--color-burgundy);" />
          <div>
            <strong style="display: block; font-size: 0.8rem;">Tarjeta / Apple Pay / Google Pay (Mercado Pago)</strong>
            <span style="font-size: 0.72rem; color: var(--color-muted);">Enlace seguro de liquidación inmediata.</span>
          </div>
        </label>

        <div id="spei-details-box" class="spei-box">
          <strong>Resumen para transferencia SPEI</strong>
          <span>Beneficiario: ${SITE_CONFIG.speiDetails.beneficiary}</span>
          <span>CLABE: <code style="font-weight: 600;">${SITE_CONFIG.speiDetails.clabeFormatted}</code></span>
          <span>Concepto / Referencia: <strong>${folio}</strong></span>
          <button type="button" id="copy-clabe-btn" class="btn btn-secondary btn--sm" style="margin-top: 0.25rem; align-self: flex-start;">
            Copiar CLABE SPEI
          </button>
        </div>

        <div id="mp-details-box" class="spei-box" hidden>
          <strong>Pago digital vía Mercado Pago</strong>
          <span>Acepta tarjetas de débito, crédito, Apple Pay y Google Pay con confirmación instantánea.</span>
          <a
            href="${SITE_CONFIG.mercadoPagoCheckoutUrl}"
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn-secondary btn--sm"
            style="margin-top: 0.25rem; align-self: flex-start;"
          >
            Abrir enlace Mercado Pago
          </a>
        </div>
      </div>

      <p id="checkout-error" class="field__error" hidden></p>
    </form>
  `;

  const updateSummaryFooter = () => {
    const shipping = getShippingCost();
    const grandTotal = snapshot.subtotalMXN + shipping;
    const payToday = snapshot.dueNowMXN + shipping;

    footerEl.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 0.35rem; margin-bottom: 0.75rem;">
        <div style="display: flex; justify-content: space-between; font-size: var(--text-xs); color: var(--color-muted);">
          <span>Entrega (${selectedPointId === 'domicilio-local' ? 'Domicilio local' : 'Punto seguro Cuernavaca'})</span>
          <strong>${shipping === 0 ? 'Sin costo' : formatMXN(shipping)}</strong>
        </div>
        <div style="display: flex; justify-content: space-between; font-size: var(--text-sm);">
          <span>Total del pedido (IVA incluido)</span>
          <strong>${formatMXN(grandTotal)}</strong>
        </div>
        ${
          snapshot.hasMadeToOrder
            ? `<div style="display: flex; justify-content: space-between; font-size: var(--text-xs); color: var(--color-warn);">
                 <span>Anticipo hoy (incluye 50% piezas bajo pedido)</span>
                 <strong>${formatMXN(payToday)}</strong>
               </div>`
            : ''
        }
      </div>
      <button type="button" id="send-whatsapp-order-btn" class="btn btn-primary btn--full">
        Confirmar pedido en WhatsApp Business
      </button>
      <p style="font-size: 0.68rem; color: var(--color-muted); text-align: center; margin-top: 0.5rem;">
        ${SITE_CONFIG.slaResponseText}
      </p>
    `;

    const waBtn = document.getElementById('send-whatsapp-order-btn');
    if (waBtn) {
      waBtn.addEventListener('click', () => {
        const nameInput = document.getElementById('co-customer-name');
        const phoneInput = document.getElementById('co-customer-phone');
        const dateInput = document.getElementById('co-delivery-date');
        const windowSelect = document.getElementById('co-delivery-window');
        const homeAddrInput = document.getElementById('co-home-address');
        const errEl = document.getElementById('checkout-error');

        const name = nameInput.value.trim();
        const phone = phoneInput.value.trim();
        const date = dateInput.value;
        const deliveryWindow = windowSelect.value;
        const homeAddr = homeAddrInput ? homeAddrInput.value.trim() : '';

        if (!name || phone.length < 8 || !date) {
          errEl.textContent = 'Por favor completa tu nombre, WhatsApp y fecha preferida de entrega.';
          errEl.hidden = false;
          return;
        }
        if (selectedPointId === 'domicilio-local' && !homeAddr) {
          errEl.textContent = 'Por favor indica colonia y referencia para entrega local.';
          errEl.hidden = false;
          return;
        }
        errEl.hidden = true;

        const pointObj = SITE_CONFIG.safePickupPoints.find((p) => p.id === selectedPointId);
        const pointText =
          selectedPointId === 'domicilio-local'
            ? `${pointObj.name} — ${homeAddr}`
            : pointObj.name;

        const itemsLines = snapshot.items
          .map(
            (i) =>
              `- ${i.qty}x ${i.product.name} | SKU: ${i.product.id} | Talla: ${i.size} | ${i.product.weightGrams} g | ${i.isMadeToOrder ? 'Bajo pedido (50% anticipo)' : 'Disponible'} — ${formatMXN(i.lineTotalMXN)}`
          )
          .join('\n');

        const paymentLabel =
          selectedPayment === 'spei'
            ? `Transferencia SPEI (CLABE ${SITE_CONFIG.speiDetails.clabeFormatted})`
            : 'Tarjeta / Apple Pay / Google Pay (Mercado Pago)';

        const message = [
          `Hola Joyería Picasso, quiero confirmar mi pedido:`,
          `Folio: ${folio}`,
          `Cliente: ${name} (${phone})`,
          ``,
          `Piezas en Plata Ley .925:`,
          itemsLines,
          ``,
          `Entrega: ${pointText}`,
          `Fecha y horario preferido: ${date} (${deliveryWindow})`,
          `Método de pago: ${paymentLabel}`,
          `Envío: ${shipping === 0 ? 'Sin costo' : formatMXN(shipping)}`,
          `Total del pedido: ${formatMXN(grandTotal)}`,
          snapshot.hasMadeToOrder
            ? `Anticipo a cubrir hoy (50% en piezas bajo pedido): ${formatMXN(payToday)}`
            : '',
        ]
          .filter(Boolean)
          .join('\n');

        trackEvent('LeadWA', { folio, value: grandTotal, payment: selectedPayment });
        window.open(buildWhatsAppUrl(message), '_blank', 'noopener,noreferrer');
      });
    }
  };

  updateSummaryFooter();

  document.getElementById('back-to-cart-btn')?.addEventListener('click', () => {
    setCheckoutView(false);
  });

  bodyEl.querySelectorAll('input[name="pickupPoint"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      selectedPointId = radio.value;
      bodyEl.querySelectorAll('[data-point-card]').forEach((c) => {
        c.classList.toggle('is-selected', c.dataset.pointCard === selectedPointId);
      });
      const homeWrap = document.getElementById('home-address-wrap');
      if (homeWrap) homeWrap.hidden = selectedPointId !== 'domicilio-local';
      updateSummaryFooter();
    });
  });

  bodyEl.querySelectorAll('input[name="payMethod"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      selectedPayment = radio.value;
      bodyEl.querySelectorAll('[data-pay-card]').forEach((c) => {
        c.classList.toggle('is-selected', c.dataset.payCard === selectedPayment);
      });
      const speiBox = document.getElementById('spei-details-box');
      const mpBox = document.getElementById('mp-details-box');
      if (speiBox) speiBox.hidden = selectedPayment !== 'spei';
      if (mpBox) mpBox.hidden = selectedPayment !== 'mercadopago';
    });
  });

  document.getElementById('copy-clabe-btn')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(SITE_CONFIG.speiDetails.clabe);
      onShowToast('CLABE SPEI copiada al portapapeles.');
    } catch {
      onShowToast(`CLABE: ${SITE_CONFIG.speiDetails.clabe}`);
    }
  });
}
