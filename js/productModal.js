/* ==========================================================================
   JOYERÍA PICASSO — MODAL DE FICHA TÉCNICA DE PRODUCTO (NOM-033 + LFPC)
   ========================================================================== */

import { buildWhatsAppUrl, formatMXN } from './config.js';
import { addToCart, isWishlisted, toggleWishlist } from './cart.js';
import { trackEvent } from './analytics.js';

export function renderProductModal(product, callbacks = {}) {
  const container = document.getElementById('product-modal-content');
  if (!container || !product) return;

  const isMadeToOrder = product.stock === 0 || product.availabilityType === 'made_to_order';
  let activeImageType = 'studio';
  let selectedSize = (product.sizes && product.sizes[0]) || 'Única';

  const viewMap = {
    studio: { src: product.images.studio, label: 'Estudio' },
    worn: { src: product.images.worn, label: 'Puesta en piel' },
    stamp925: { src: product.images.stamp925, label: 'Quintado .925' },
  };

  trackEvent('ViewContent', {
    sku: product.id,
    name: product.name,
    value: product.priceMXN,
    currency: 'MXN',
  });

  const sizesHtml = (product.sizes || ['Única'])
    .map(
      (sz, idx) => `
      <button type="button" class="size-chip ${idx === 0 ? 'is-active' : ''}" data-size-value="${sz}">
        ${sz}
      </button>
    `
    )
    .join('');

  const statusBadge = isMadeToOrder
    ? `<span class="badge badge--warn">Bajo pedido (Taxco · Anticipo 50%: ${formatMXN(Math.round(product.priceMXN * 0.5))})</span>`
    : `<span class="badge badge--ok">Entrega inmediata (${product.stock} disponibles)</span>`;

  const wishActive = isWishlisted(product.id);

  container.innerHTML = `
    <div class="pdp-grid">
      <div class="pdp-gallery">
        <div id="pdp-stage" class="pdp-stage">
          <img id="pdp-main-img" src="${viewMap.studio.src}" alt="${product.name} — vista estudio" />
        </div>
        <div class="pdp-thumbs">
          <button type="button" class="pdp-thumb is-active" data-view="studio">
            <img src="${viewMap.studio.src}" alt="Vista estudio ${product.name}" />
            <span>Estudio</span>
          </button>
          <button type="button" class="pdp-thumb" data-view="worn">
            <img src="${viewMap.worn.src}" alt="Vista puesta ${product.name}" />
            <span>En piel</span>
          </button>
          <button type="button" class="pdp-thumb" data-view="stamp925">
            <img src="${viewMap.stamp925.src}" alt="Toma macro quintado .925" />
            <span>Quintado .925</span>
          </button>
        </div>
      </div>

      <div class="pdp-info">
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.75rem;">
          <span class="eyebrow">${product.categoryLabel} · SKU ${product.id}</span>
          <button type="button" id="pdp-wish-btn" class="product-card__wish ${wishActive ? 'is-active' : ''}" aria-label="Guardar en favoritos">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25">
              <path d="M12 20.25s-7.5-4.7-7.5-10.2A4.3 4.3 0 0 1 8.8 5.75c1.45 0 2.55.75 3.2 1.85.65-1.1 1.75-1.85 3.2-1.85a4.3 4.3 0 0 1 4.3 4.3c0 5.5-7.5 10.2-7.5 10.2Z"/>
            </svg>
          </button>
        </div>

        <h2 id="pdp-modal-title" style="font-size: 1.65rem;">${product.name}</h2>

        <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem;">
          <strong style="font-size: 1.35rem;">${formatMXN(product.priceMXN)}</strong>
          ${statusBadge}
        </div>
        <p style="font-size: var(--text-xs); color: var(--color-muted);">
          Precio total con IVA incluido · Paga por transferencia SPEI directa o Mercado Pago (tarjetas, Apple Pay, Google Pay).
        </p>

        <p style="font-size: var(--text-sm); color: var(--color-ink);">${product.description}</p>

        <div>
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.45rem;">
            <span class="field__label">Talla / Largo</span>
            <button type="button" id="pdp-open-size-guide" class="btn-link" style="min-height: auto; font-size: 0.68rem;">
              Guía de tallas y largos
            </button>
          </div>
          <div class="pdp-sizes">${sizesHtml}</div>
        </div>

        <div class="pdp-specs" aria-label="Ficha técnica NOM-033">
          <div class="pdp-specs__row">
            <span class="pdp-specs__key">Material</span>
            <span class="pdp-specs__val">${product.purity}</span>
          </div>
          <div class="pdp-specs__row">
            <span class="pdp-specs__key">Gramaje exacto</span>
            <span class="pdp-specs__val">${product.weightGrams} g</span>
          </div>
          <div class="pdp-specs__row">
            <span class="pdp-specs__key">Dimensiones</span>
            <span class="pdp-specs__val">${product.dimensions}</span>
          </div>
          <div class="pdp-specs__row">
            <span class="pdp-specs__key">Origen</span>
            <span class="pdp-specs__val">${product.origin}</span>
          </div>
          <div class="pdp-specs__row">
            <span class="pdp-specs__key">Acabado</span>
            <span class="pdp-specs__val">${product.finish}</span>
          </div>
          <div class="pdp-specs__row">
            <span class="pdp-specs__key">Incluye</span>
            <span class="pdp-specs__val">Estuche Burgundy Luxury, tarjeta de autenticidad y guía de cuidado</span>
          </div>
          <div class="pdp-specs__row">
            <span class="pdp-specs__key">Cuidado</span>
            <span class="pdp-specs__val">${product.careNotes}</span>
          </div>
        </div>

        <div style="display: flex; flex-direction: column; gap: 0.65rem; margin-top: 0.5rem;">
          <button type="button" id="pdp-add-bag-btn" class="btn btn-primary btn--full">
            Agregar a la bolsa
          </button>
          <a id="pdp-wa-consult" href="#" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn--full">
            Consultar esta pieza por WhatsApp
          </a>
        </div>
      </div>
    </div>

    <div class="pdp-sticky-mobile">
      <div>
        <span style="display: block; font-size: 0.68rem; color: var(--color-muted); text-transform: uppercase;">Total MXN</span>
        <strong style="font-size: 1.05rem;">${formatMXN(product.priceMXN)}</strong>
      </div>
      <button type="button" id="pdp-add-bag-mobile" class="btn btn-primary" style="flex: 1;">
        Agregar a la bolsa
      </button>
    </div>
  `;

  const updateWhatsAppHref = () => {
    const waLink = document.getElementById('pdp-wa-consult');
    if (!waLink) return;
    const msg = `Hola Joyería Picasso, me interesa consultar sobre ${product.name} (SKU: ${product.id}, Talla: ${selectedSize}, ${product.weightGrams} g, ${formatMXN(product.priceMXN)}).`;
    waLink.href = buildWhatsAppUrl(msg);
  };
  updateWhatsAppHref();

  const stage = document.getElementById('pdp-stage');
  const mainImg = document.getElementById('pdp-main-img');

  container.querySelectorAll('.pdp-thumb').forEach((thumb) => {
    thumb.addEventListener('click', () => {
      activeImageType = thumb.dataset.view;
      container.querySelectorAll('.pdp-thumb').forEach((t) => t.classList.remove('is-active'));
      thumb.classList.add('is-active');
      mainImg.src = viewMap[activeImageType].src;
      mainImg.alt = `${product.name} — ${viewMap[activeImageType].label}`;
      stage.classList.toggle('is-macro-zoom', activeImageType === 'stamp925');
    });
  });

  container.querySelectorAll('.size-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      selectedSize = chip.dataset.sizeValue;
      container.querySelectorAll('.size-chip').forEach((c) => c.classList.remove('is-active'));
      chip.classList.add('is-active');
      updateWhatsAppHref();
    });
  });

  const handleAdd = () => {
    addToCart(product, selectedSize, 1);
    if (callbacks.onAfterAdd) callbacks.onAfterAdd();
  };

  document.getElementById('pdp-add-bag-btn')?.addEventListener('click', handleAdd);
  document.getElementById('pdp-add-bag-mobile')?.addEventListener('click', handleAdd);

  document.getElementById('pdp-wish-btn')?.addEventListener('click', (e) => {
    const added = toggleWishlist(product.id);
    e.currentTarget.classList.toggle('is-active', added);
    if (callbacks.onWishlistChange) callbacks.onWishlistChange();
  });

  document.getElementById('pdp-open-size-guide')?.addEventListener('click', () => {
    if (callbacks.onOpenSizeGuide) callbacks.onOpenSizeGuide();
  });
}
