/* ==========================================================================
   JOYERÍA PICASSO — ESTADO DEL CARRITO, FAVORITOS Y LÓGICA DE BUNDLING
   ========================================================================== */

import { SITE_CONFIG, formatMXN } from './config.js';
import { trackEvent } from './analytics.js';

let productsCatalog = [];
let cartItems = [];
let wishlistIds = [];
let isCheckoutView = false;

let onOpenProductCallback = () => {};
let onRenderCheckoutCallback = () => {};
let onShowToastCallback = () => {};

function loadPersistedState() {
  try {
    const savedCart = JSON.parse(localStorage.getItem(SITE_CONFIG.storageKeys.cart) || '[]');
    const savedWish = JSON.parse(localStorage.getItem(SITE_CONFIG.storageKeys.wishlist) || '[]');
    cartItems = Array.isArray(savedCart) ? savedCart : [];
    wishlistIds = Array.isArray(savedWish) ? savedWish : [];
  } catch {
    cartItems = [];
    wishlistIds = [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(SITE_CONFIG.storageKeys.cart, JSON.stringify(cartItems));
  } catch {
    // Ignorar errores de cuota
  }
}

function saveWishlist() {
  try {
    localStorage.setItem(SITE_CONFIG.storageKeys.wishlist, JSON.stringify(wishlistIds));
  } catch {
    // Ignorar errores de cuota
  }
}

export function initCart(products, callbacks = {}) {
  productsCatalog = products;
  onOpenProductCallback = callbacks.onOpenProduct || (() => {});
  onRenderCheckoutCallback = callbacks.onRenderCheckout || (() => {});
  onShowToastCallback = callbacks.onShowToast || (() => {});
  loadPersistedState();
  updateHeaderBadges();
  renderCartDrawer();
  renderWishlistDrawer();
}

export function getCartSnapshot() {
  const enriched = cartItems
    .map((item) => {
      const product = productsCatalog.find((p) => p.id === item.productId);
      if (!product) return null;
      return {
        ...item,
        product,
        isMadeToOrder: product.stock === 0 || product.availabilityType === 'made_to_order',
        lineTotalMXN: product.priceMXN * item.qty,
        lineWeightGrams: product.weightGrams * item.qty,
      };
    })
    .filter(Boolean);

  const totalCount = enriched.reduce((sum, i) => sum + i.qty, 0);
  const subtotalMXN = enriched.reduce((sum, i) => sum + i.lineTotalMXN, 0);
  const totalWeightGrams = Number(
    enriched.reduce((sum, i) => sum + i.lineWeightGrams, 0).toFixed(1)
  );
  const hasMadeToOrder = enriched.some((i) => i.isMadeToOrder);
  const threshold = SITE_CONFIG.freeLocalShippingThresholdMXN;
  const freeShippingUnlocked = subtotalMXN >= threshold;
  const amountToFreeShipping = Math.max(0, threshold - subtotalMXN);

  const madeToOrderTotalMXN = enriched
    .filter((i) => i.isMadeToOrder)
    .reduce((sum, i) => sum + i.lineTotalMXN, 0);
  const inStockTotalMXN = subtotalMXN - madeToOrderTotalMXN;
  const dueNowMXN = Math.round(
    inStockTotalMXN + madeToOrderTotalMXN * SITE_CONFIG.madeToOrderDepositRate
  );

  return {
    items: enriched,
    totalCount,
    subtotalMXN,
    totalWeightGrams,
    hasMadeToOrder,
    freeShippingUnlocked,
    amountToFreeShipping,
    dueNowMXN,
    balanceOnDeliveryMXN: subtotalMXN - dueNowMXN,
  };
}

export function isWishlisted(productId) {
  return wishlistIds.includes(productId);
}

export function toggleWishlist(productId) {
  const exists = wishlistIds.includes(productId);
  if (exists) {
    wishlistIds = wishlistIds.filter((id) => id !== productId);
  } else {
    wishlistIds = [...wishlistIds, productId];
    const prod = productsCatalog.find((p) => p.id === productId);
    if (prod) {
      trackEvent('AddToWishlist', { sku: prod.id, value: prod.priceMXN, currency: 'MXN' });
    }
  }
  saveWishlist();
  updateHeaderBadges();
  renderWishlistDrawer();
  return !exists;
}

export function addToCart(product, selectedSize, qty = 1) {
  const size = selectedSize || (product.sizes && product.sizes[0]) || 'Única';
  const key = `${product.id}__${size}`;
  const existing = cartItems.find((i) => i.key === key);
  if (existing) {
    existing.qty += qty;
  } else {
    cartItems.push({ key, productId: product.id, size, qty });
  }
  isCheckoutView = false;
  saveCart();
  updateHeaderBadges(true);
  renderCartDrawer();
  trackEvent('AddToCart', {
    sku: product.id,
    name: product.name,
    value: product.priceMXN * qty,
    currency: 'MXN',
  });
  onShowToastCallback(`${product.name} agregada a tu bolsa.`);
}

export function addMultipleToCart(productsList, label = 'Set curado') {
  productsList.forEach((product) => {
    const size = (product.sizes && product.sizes[0]) || 'Única';
    const key = `${product.id}__${size}`;
    const existing = cartItems.find((i) => i.key === key);
    if (existing) {
      existing.qty += 1;
    } else {
      cartItems.push({ key, productId: product.id, size, qty: 1 });
    }
  });
  isCheckoutView = false;
  saveCart();
  updateHeaderBadges(true);
  renderCartDrawer();
  onShowToastCallback(`${label} agregado a tu bolsa.`);
}

export function updateItemQty(key, delta) {
  const item = cartItems.find((i) => i.key === key);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) {
    cartItems = cartItems.filter((i) => i.key !== key);
  }
  saveCart();
  updateHeaderBadges();
  renderCartDrawer();
}

export function removeCartItem(key) {
  cartItems = cartItems.filter((i) => i.key !== key);
  saveCart();
  updateHeaderBadges();
  renderCartDrawer();
}

export function setCheckoutView(flag) {
  isCheckoutView = flag;
  renderCartDrawer();
}

export function clearCartAfterOrder() {
  cartItems = [];
  isCheckoutView = false;
  saveCart();
  updateHeaderBadges(true);
  renderCartDrawer();
}

function updateHeaderBadges(pulseCart = false) {
  const cartBadge = document.getElementById('cart-count');
  const wishBadge = document.getElementById('wishlist-count');
  const snapshot = getCartSnapshot();

  if (cartBadge) {
    cartBadge.textContent = String(snapshot.totalCount);
    cartBadge.hidden = snapshot.totalCount === 0;
    if (pulseCart && snapshot.totalCount > 0) {
      cartBadge.classList.remove('is-pulsing');
      void cartBadge.offsetWidth;
      cartBadge.classList.add('is-pulsing');
    }
  }
  if (wishBadge) {
    wishBadge.textContent = String(wishlistIds.length);
    wishBadge.hidden = wishlistIds.length === 0;
  }
}

function findComplementaryUpsell(snapshot) {
  if (snapshot.totalCount !== 1) return null;
  const current = snapshot.items[0].product;
  const preferredCategories =
    current.category === 'huggies'
      ? ['cadenas', 'dijes']
      : current.category === 'cadenas'
        ? ['huggies', 'dijes']
        : ['huggies', 'cadenas'];

  return (
    productsCatalog.find(
      (p) =>
        p.id !== current.id &&
        p.stock > 0 &&
        p.bundleEligible &&
        preferredCategories.includes(p.category)
    ) || null
  );
}

export function renderCartDrawer() {
  const bodyEl = document.getElementById('cart-drawer-body');
  const footerEl = document.getElementById('cart-drawer-footer');
  if (!bodyEl || !footerEl) return;

  const snapshot = getCartSnapshot();

  if (snapshot.items.length === 0) {
    bodyEl.innerHTML = `
      <div style="padding: 2.5rem 0; text-align: center; display: flex; flex-direction: column; gap: 1rem; align-items: center;">
        <p style="font-family: var(--font-display); font-size: 1.1rem;">Tu bolsa está vacía</p>
        <p style="font-size: var(--text-sm); color: var(--color-muted); max-width: 32ch;">
          Explora nuestras piezas en plata sólida Ley .925 o arma un set con envío local gratis en Cuernavaca.
        </p>
        <button type="button" class="btn btn-primary" data-close-overlay data-route="catalogo">Explorar catálogo</button>
      </div>
    `;
    footerEl.innerHTML = '';
    return;
  }

  if (isCheckoutView) {
    onRenderCheckoutCallback(snapshot, bodyEl, footerEl);
    return;
  }

  const progressScale = Math.min(
    1,
    Math.max(0, snapshot.subtotalMXN / SITE_CONFIG.freeLocalShippingThresholdMXN)
  );
  const prevScale = Number(bodyEl.dataset.shippingScale || 0);
  const justUnlocked = snapshot.freeShippingUnlocked && prevScale < 1;
  bodyEl.dataset.shippingScale = progressScale.toFixed(4);

  const meterMessage = snapshot.freeShippingUnlocked
    ? 'Envío local sin costo en Cuernavaca desbloqueado.'
    : `Te faltan <strong>${formatMXN(snapshot.amountToFreeShipping)}</strong> para envío local sin costo a domicilio en Cuernavaca (puntos públicos siempre sin costo).`;

  const itemsHtml = snapshot.items
    .map(
      (item) => `
      <div class="cart-item">
        <img src="${item.product.images.studio}" alt="${item.product.name}" class="cart-item__img" />
        <div style="display: flex; flex-direction: column; gap: 0.3rem;">
          <div style="display: flex; justify-content: space-between; gap: 0.5rem;">
            <strong style="font-family: var(--font-display); font-size: 0.92rem;">${item.product.name}</strong>
            <button type="button" class="btn-link" style="min-height: auto; font-size: 0.68rem;" data-cart-remove="${item.key}">Quitar</button>
          </div>
          <span style="font-size: 0.72rem; color: var(--color-muted); text-transform: uppercase; letter-spacing: 0.05em;">
            SKU ${item.product.id} · Talla ${item.size} · ${item.product.weightGrams} g
          </span>
          ${
            item.isMadeToOrder
              ? `<span class="badge badge--warn" style="align-self: flex-start; font-size: 0.62rem;">Bajo pedido Taxco · 50% anticipo</span>`
              : ''
          }
          <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 0.35rem;">
            <div class="cart-qty">
              <button type="button" aria-label="Reducir cantidad" data-cart-dec="${item.key}">−</button>
              <span>${item.qty}</span>
              <button type="button" aria-label="Aumentar cantidad" data-cart-inc="${item.key}">+</button>
            </div>
            <strong style="font-size: 0.88rem;">${formatMXN(item.lineTotalMXN)}</strong>
          </div>
        </div>
      </div>
    `
    )
    .join('');

  const upsell = findComplementaryUpsell(snapshot);
  const upsellHtml = upsell
    ? `
    <div class="cart-upsell">
      <p class="eyebrow" style="font-size: 0.68rem;">Sugerencia para completar tu set</p>
      <div style="display: grid; grid-template-columns: 52px 1fr auto; gap: 0.75rem; align-items: center;">
        <img src="${upsell.images.studio}" alt="${upsell.name}" style="width: 52px; height: 64px; object-fit: cover; border: var(--border-hairline);" />
        <div>
          <strong style="display: block; font-size: 0.82rem;">${upsell.name}</strong>
          <span style="font-size: 0.72rem; color: var(--color-muted);">${formatMXN(upsell.priceMXN)} · ${upsell.weightGrams} g</span>
        </div>
        <button type="button" class="btn btn-outline-burgundy btn--sm" data-cart-upsell="${upsell.id}">
          Agregar
        </button>
      </div>
    </div>
  `
    : '';

  bodyEl.innerHTML = `
    <div class="shipping-meter ${justUnlocked ? 'is-complete-pop' : ''}">
      <p class="shipping-meter__text">${meterMessage}</p>
      <div class="shipping-meter__track">
        <div
          class="shipping-meter__fill ${snapshot.freeShippingUnlocked ? 'is-complete' : ''}"
          style="transform: scaleX(${prevScale.toFixed(4)})"
        ></div>
      </div>
    </div>
    <div>${itemsHtml}</div>
    ${upsellHtml}
  `;

  requestAnimationFrame(() => {
    const fillEl = bodyEl.querySelector('.shipping-meter__fill');
    if (fillEl) {
      fillEl.style.transform = `scaleX(${progressScale.toFixed(4)})`;
    }
  });

  footerEl.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 0.5rem; margin-bottom: 0.85rem;">
      <div style="display: flex; justify-content: space-between; font-size: var(--text-sm);">
        <span>Subtotal (${snapshot.totalCount} ${snapshot.totalCount === 1 ? 'pieza' : 'piezas'} · ${snapshot.totalWeightGrams} g)</span>
        <strong>${formatMXN(snapshot.subtotalMXN)}</strong>
      </div>
      ${
        snapshot.hasMadeToOrder
          ? `<div style="display: flex; justify-content: space-between; font-size: var(--text-xs); color: var(--color-warn);">
               <span>Anticipo requerido hoy (incluye 50% bajo pedido)</span>
               <strong>${formatMXN(snapshot.dueNowMXN)}</strong>
             </div>`
          : ''
      }
      <p style="font-size: 0.7rem; color: var(--color-muted);">
        Incluye estuche rígido de presentación y tarjeta de autenticidad .925. Precios con IVA incluido.
      </p>
    </div>
    <button type="button" id="proceed-checkout-btn" class="btn btn-primary btn--full">
      Finalizar pedido
    </button>
  `;

  bodyEl.querySelectorAll('[data-cart-inc]').forEach((btn) => {
    btn.addEventListener('click', () => updateItemQty(btn.dataset.cartInc, 1));
  });
  bodyEl.querySelectorAll('[data-cart-dec]').forEach((btn) => {
    btn.addEventListener('click', () => updateItemQty(btn.dataset.cartDec, -1));
  });
  bodyEl.querySelectorAll('[data-cart-remove]').forEach((btn) => {
    btn.addEventListener('click', () => removeCartItem(btn.dataset.cartRemove));
  });
  const upsellBtn = bodyEl.querySelector('[data-cart-upsell]');
  if (upsellBtn) {
    upsellBtn.addEventListener('click', () => {
      const target = productsCatalog.find((p) => p.id === upsellBtn.dataset.cartUpsell);
      if (target) addToCart(target);
    });
  }

  const checkoutBtn = document.getElementById('proceed-checkout-btn');
  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', () => {
      trackEvent('InitiateCheckout', {
        value: snapshot.subtotalMXN,
        currency: 'MXN',
        num_items: snapshot.totalCount,
      });
      setCheckoutView(true);
    });
  }
}

export function renderWishlistDrawer() {
  const bodyEl = document.getElementById('wishlist-body');
  if (!bodyEl) return;

  const items = wishlistIds
    .map((id) => productsCatalog.find((p) => p.id === id))
    .filter(Boolean);

  if (items.length === 0) {
    bodyEl.innerHTML = `
      <div style="padding: 2.5rem 0; text-align: center;">
        <p style="font-family: var(--font-display); font-size: 1.05rem;">Aún no tienes favoritos guardados</p>
        <p style="font-size: var(--text-sm); color: var(--color-muted); margin-top: 0.5rem;">
          Guarda tus piezas favoritas con el icono de corazón para compararlas después.
        </p>
      </div>
    `;
    return;
  }

  bodyEl.innerHTML = items
    .map(
      (prod) => `
      <div class="cart-item">
        <img src="${prod.images.studio}" alt="${prod.name}" class="cart-item__img" />
        <div style="display: flex; flex-direction: column; gap: 0.35rem;">
          <strong style="font-family: var(--font-display); font-size: 0.92rem;">${prod.name}</strong>
          <span style="font-size: 0.72rem; color: var(--color-muted);">Ley .925 · ${prod.weightGrams} g · ${formatMXN(prod.priceMXN)}</span>
          <div style="display: flex; gap: 0.5rem; margin-top: 0.35rem;">
            <button type="button" class="btn btn-primary btn--sm" data-wish-add="${prod.id}">Agregar a bolsa</button>
            <button type="button" class="btn btn-secondary btn--sm" data-wish-view="${prod.id}">Ver ficha</button>
          </div>
        </div>
      </div>
    `
    )
    .join('');

  bodyEl.querySelectorAll('[data-wish-add]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const prod = productsCatalog.find((p) => p.id === btn.dataset.wishAdd);
      if (prod) addToCart(prod);
    });
  });
  bodyEl.querySelectorAll('[data-wish-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const prod = productsCatalog.find((p) => p.id === btn.dataset.wishView);
      if (prod) onOpenProductCallback(prod);
    });
  });
}
