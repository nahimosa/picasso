/* ==========================================================================
   JOYERÍA PICASSO — MOTOR DE CATÁLOGO, BÚSQUEDA, SETS Y TESTIMONIOS
   ========================================================================== */

import { SITE_CONFIG, formatMXN } from './config.js';
import { addMultipleToCart, addToCart, isWishlisted, toggleWishlist } from './cart.js';

const state = {
  products: [],
  bundles: [],
  reviews: [],
  filters: {
    category: 'all',
    price: 'all',
    style: 'all',
    availability: 'all',
    sort: 'popular',
  },
  selectedBundleIds: new Set(['PIC-HUG-001']),
};

let onOpenProductModal = () => {};
let onCloseOverlays = () => {};
let onNavigateView = () => {};
let onRefreshReveals = () => {};

function readFiltersFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const cat = params.get('categoria');
  const price = params.get('precio');
  const style = params.get('estilo');
  const avail = params.get('disponibilidad');
  const sort = params.get('orden');

  if (cat) state.filters.category = cat;
  if (price) state.filters.price = price;
  if (style) state.filters.style = style;
  if (avail) state.filters.availability = avail;
  if (sort) state.filters.sort = sort;
}

function syncUrlParams() {
  const params = new URLSearchParams(window.location.search);
  const map = {
    categoria: state.filters.category,
    precio: state.filters.price,
    estilo: state.filters.style,
    disponibilidad: state.filters.availability,
    orden: state.filters.sort === 'popular' ? 'all' : state.filters.sort,
  };

  Object.entries(map).forEach(([key, val]) => {
    if (!val || val === 'all') {
      params.delete(key);
    } else {
      params.set(key, val);
    }
  });

  const queryString = params.toString();
  const currentHash = window.location.hash || (queryString ? '#catalogo' : '');
  const nextUrl = `${window.location.pathname}${queryString ? `?${queryString}` : ''}${currentHash}`;
  window.history.replaceState({}, '', nextUrl);
}

function matchesPriceRange(price, range) {
  if (range === '0-450') return price <= 450;
  if (range === '451-750') return price >= 451 && price <= 750;
  if (range === '751+') return price >= 751;
  return true;
}

function getFilteredProducts() {
  const { category, price, style, availability, sort } = state.filters;

  const list = state.products.filter((prod) => {
    if (category !== 'all' && prod.category !== category) return false;
    if (!matchesPriceRange(prod.priceMXN, price)) return false;

    if (style === 'minimalist' && !prod.isMinimalistNiche) return false;
    if (style === 'gift' && !prod.isGiftRecommended) return false;
    if (style === 'new' && !prod.isNew) return false;

    const isOrder = prod.stock === 0 || prod.availabilityType === 'made_to_order';
    if (availability === 'in_stock' && isOrder) return false;
    if (availability === 'made_to_order' && !isOrder) return false;

    return true;
  });

  if (sort === 'price-asc') {
    list.sort((a, b) => a.priceMXN - b.priceMXN);
  } else if (sort === 'price-desc') {
    list.sort((a, b) => b.priceMXN - a.priceMXN);
  } else {
    list.sort((a, b) => Number(b.isPopular) - Number(a.isPopular));
  }

  return list;
}

function syncControlsUI() {
  const dCat = document.getElementById('filter-category');
  const dStyle = document.getElementById('filter-style');
  const dAvail = document.getElementById('filter-availability');
  const dSort = document.getElementById('sort-catalog');

  const mCat = document.getElementById('m-filter-category');
  const mPrice = document.getElementById('m-filter-price');
  const mStyle = document.getElementById('m-filter-style');
  const mAvail = document.getElementById('m-filter-availability');
  const mSort = document.getElementById('m-sort-catalog');

  if (dCat) dCat.value = state.filters.category;
  if (dStyle) dStyle.value = state.filters.style;
  if (dAvail) dAvail.value = state.filters.availability;
  if (dSort) dSort.value = state.filters.sort;

  if (mCat) mCat.value = state.filters.category;
  if (mPrice) mPrice.value = state.filters.price;
  if (mStyle) mStyle.value = state.filters.style;
  if (mAvail) mAvail.value = state.filters.availability;
  if (mSort) mSort.value = state.filters.sort;

  document.querySelectorAll('[data-price-filter]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.priceFilter === state.filters.price);
  });

  document.querySelectorAll('[data-price-quick]').forEach((btn) => {
    const active = state.filters.price === btn.dataset.priceQuick;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  document.querySelectorAll('[data-category-trigger]').forEach((card) => {
    card.classList.toggle('is-active', card.dataset.categoryTrigger === state.filters.category);
  });

  const hasActiveFilter =
    state.filters.category !== 'all' ||
    state.filters.price !== 'all' ||
    state.filters.style !== 'all' ||
    state.filters.availability !== 'all';

  const clearBtn = document.getElementById('clear-filters-btn');
  if (clearBtn) clearBtn.hidden = !hasActiveFilter;
}

function createProductCardMarkup(prod, index = 0) {
  const isOrder = prod.stock === 0 || prod.availabilityType === 'made_to_order';
  const wishActive = isWishlisted(prod.id);
  const statusText = isOrder ? 'Bajo pedido (Taxco · Anticipo 50%)' : 'Disponible';
  const availabilitySummary = isOrder ? 'Bajo pedido 50%' : 'Disponible';
  const delayMs = (index % 4) * 65;

  return `
    <article class="product-card" data-sku="${prod.id}" data-reveal style="--reveal-delay: ${delayMs}ms">
      <div class="product-card__media">
        <div class="product-card__top-bar">
          <span class="product-card__status ${isOrder ? 'product-card__status--order' : ''}">
            ${statusText}
          </span>
          <button
            type="button"
            class="product-card__wish ${wishActive ? 'is-active' : ''}"
            data-wish-toggle="${prod.id}"
            aria-label="Guardar ${prod.name} en favoritos"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25">
              <path d="M12 20.25s-7.5-4.7-7.5-10.2A4.3 4.3 0 0 1 8.8 5.75c1.45 0 2.55.75 3.2 1.85.65-1.1 1.75-1.85 3.2-1.85a4.3 4.3 0 0 1 4.3 4.3c0 5.5-7.5 10.2-7.5 10.2Z"/>
            </svg>
          </button>
        </div>

        <div class="product-card__track" data-card-track="${prod.id}">
          <div class="product-card__slide">
            <button
              type="button"
              class="product-card__media-btn"
              data-open-product="${prod.id}"
              aria-label="Ver detalles de ${prod.name}"
            >
              <img
                src="${prod.images.studio}"
                alt="${prod.name} en plata Ley .925"
                class="product-card__img"
                loading="eager"
                decoding="async"
                width="720"
                height="900"
              />
            </button>
          </div>
          <div class="product-card__slide product-card__slide--hover">
            <button
              type="button"
              class="product-card__media-btn"
              data-open-product="${prod.id}"
              aria-label="Ver ${prod.name} puesta en piel"
            >
              <img
                src="${prod.images.worn}"
                alt="${prod.name} puesta en piel"
                class="product-card__img"
                loading="${index < 6 ? 'eager' : 'lazy'}"
                decoding="async"
                width="720"
                height="900"
              />
            </button>
          </div>
        </div>

        <div class="product-card__dots" aria-hidden="true">
          <span class="product-card__dot is-active" data-dot="0"></span>
          <span class="product-card__dot" data-dot="1"></span>
        </div>
        <button
          type="button"
          class="product-card__view-toggle"
          data-slide-toggle="${prod.id}"
          aria-pressed="false"
        >
          En piel
        </button>
      </div>

      <div class="product-card__body">
        <p class="product-card__meta">Ley .925 · ${prod.weightGrams} g · ${availabilitySummary}</p>
        <h3 class="product-card__title">
          <button type="button" class="product-card__title-btn" data-open-product="${prod.id}">
            ${prod.name}
          </button>
        </h3>
        <div class="product-card__price-row">
          <span class="product-card__price">${formatMXN(prod.priceMXN)}</span>
          <span class="product-card__origin">${prod.origin}</span>
        </div>
        <div class="product-card__actions">
          <button type="button" class="btn btn-secondary btn--sm" data-open-product="${prod.id}">
            Ver ficha
          </button>
          <button type="button" class="btn btn-primary btn--sm" data-quick-add="${prod.id}">
            Agregar a bolsa
          </button>
        </div>
      </div>
    </article>
  `;
}

export function renderCatalogGrid() {
  const grid = document.getElementById('catalog-grid');
  const countLabel = document.getElementById('catalog-count-label');
  if (!grid || !countLabel) return;

  const list = getFilteredProducts();
  syncControlsUI();
  syncUrlParams();

  countLabel.textContent = `${list.length} ${list.length === 1 ? 'pieza encontrada' : 'piezas encontradas'} · Plata Ley .925`;

  if (list.length === 0) {
    delete grid.dataset.ssr;
    grid.className = '';
    grid.innerHTML = `
      <div class="catalog-empty">
        <p style="font-family: var(--font-display); font-size: 1.15rem;">
          No encontramos piezas con esa combinación de filtros.
        </p>
        <p style="font-size: var(--text-sm); color: var(--color-muted); max-width: 46ch;">
          Puedes limpiar los filtros para ver todo nuestro inventario o solicitar la pieza exacta bajo pedido directo a Taxco.
        </p>
        <div style="display: flex; flex-wrap: wrap; gap: 0.75rem; justify-content: center;">
          <button type="button" id="empty-reset-btn" class="btn btn-secondary">Ver todo el catálogo</button>
          <a href="#pedidos-especiales" class="btn btn-primary" data-route="pedidos-especiales">Solicitar pedido especial</a>
        </div>
      </div>
    `;
    document.getElementById('empty-reset-btn')?.addEventListener('click', resetFilters);
    return;
  }

  const isDefaultState =
    state.filters.category === 'all' &&
    state.filters.price === 'all' &&
    state.filters.style === 'all' &&
    state.filters.availability === 'all' &&
    state.filters.sort === 'popular';

  if (grid.dataset.ssr === 'ready' && isDefaultState && grid.children.length === list.length) {
    delete grid.dataset.ssr;
    grid.querySelectorAll('[data-wish-toggle]').forEach((btn) => {
      btn.classList.toggle('is-active', isWishlisted(btn.dataset.wishToggle));
    });
    bindCardEvents(grid);
    onRefreshReveals();
    return;
  }

  delete grid.dataset.ssr;
  grid.className = 'catalog-grid';
  grid.innerHTML = list.map((prod, idx) => createProductCardMarkup(prod, idx)).join('');
  bindCardEvents(grid);
  onRefreshReveals();
}

function syncCardSlideUI(card, activeIndex) {
  card.querySelectorAll('.product-card__dot').forEach((dot, idx) => {
    dot.classList.toggle('is-active', idx === activeIndex);
  });
  const toggleBtn = card.querySelector('[data-slide-toggle]');
  if (toggleBtn) {
    toggleBtn.textContent = activeIndex === 1 ? 'Pieza' : 'En piel';
    toggleBtn.setAttribute('aria-pressed', String(activeIndex === 1));
  }
}

function bindCardEvents(container) {
  container.querySelectorAll('[data-open-product]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const prod = state.products.find((p) => p.id === btn.dataset.openProduct);
      if (prod) onOpenProductModal(prod);
    });
  });

  container.querySelectorAll('[data-quick-add]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const prod = state.products.find((p) => p.id === btn.dataset.quickAdd);
      if (prod) addToCart(prod);
    });
  });

  container.querySelectorAll('[data-wish-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const added = toggleWishlist(btn.dataset.wishToggle);
      btn.classList.toggle('is-active', added);
      btn.classList.remove('is-popping');
      void btn.offsetWidth;
      btn.classList.add('is-popping');
    });
  });

  container.querySelectorAll('[data-card-track]').forEach((track) => {
    const card = track.closest('.product-card');
    if (!card) return;
    track.addEventListener(
      'scroll',
      () => {
        const w = track.clientWidth || 1;
        const activeIndex = track.scrollLeft > w * 0.45 ? 1 : 0;
        syncCardSlideUI(card, activeIndex);
      },
      { passive: true }
    );
  });

  container.querySelectorAll('[data-slide-toggle]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const card = btn.closest('.product-card');
      const track = card?.querySelector('[data-card-track]');
      if (!card || !track) return;
      const w = track.clientWidth || 1;
      const current = track.scrollLeft > w * 0.45 ? 1 : 0;
      const next = current === 0 ? 1 : 0;
      track.scrollTo({ left: next * w, behavior: 'smooth' });
      syncCardSlideUI(card, next);
    });
  });
}

export function resetFilters() {
  state.filters = {
    category: 'all',
    price: 'all',
    style: 'all',
    availability: 'all',
    sort: 'popular',
  };
  renderCatalogGrid();
}

export function setCategoryAndScroll(category) {
  state.filters.category = category;
  onNavigateView('catalogo', { skipScrollTop: true });
  renderCatalogGrid();
  document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' });
}

export function renderSearchResults(query) {
  const grid = document.getElementById('search-results-grid');
  if (!grid) return;

  const q = query.trim().toLowerCase();
  const matches = q
    ? state.products.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.categoryLabel.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      )
    : state.products.slice(0, 4);

  if (matches.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1 / -1; padding: 1.5rem 0;">
        <p style="font-size: var(--text-sm); color: var(--color-muted);">
          Sin coincidencias para "<strong>${query}</strong>". Prueba buscar "huggies", "cadena", "anillo" o solicita un pedido especial a Taxco.
        </p>
      </div>
    `;
    return;
  }

  grid.innerHTML = matches
    .slice(0, 8)
    .map(
      (p) => `
      <article class="product-card" style="cursor: pointer;">
        <button type="button" data-search-pick="${p.id}" style="text-align: left; display: flex; flex-direction: column; width: 100%; height: 100%;">
          <div style="aspect-ratio: 4 / 5; overflow: hidden; border-bottom: var(--border-hairline); width: 100%;">
            <img src="${p.images.studio}" alt="${p.name}" style="width: 100%; height: 100%; object-fit: cover;" />
          </div>
          <div style="padding: 0.75rem; display: flex; flex-direction: column; gap: 0.25rem;">
            <span style="font-size: 0.65rem; color: var(--color-muted); text-transform: uppercase;">Ley .925 · ${p.weightGrams} g</span>
            <strong style="font-family: var(--font-display); font-size: 0.88rem;">${p.name}</strong>
            <span style="font-size: 0.82rem; font-weight: 600;">${formatMXN(p.priceMXN)}</span>
          </div>
        </button>
      </article>
    `
    )
    .join('');

  grid.querySelectorAll('[data-search-pick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const prod = state.products.find((p) => p.id === btn.dataset.searchPick);
      if (prod) {
        onCloseOverlays();
        onOpenProductModal(prod);
      }
    });
  });
}

function renderCuratedBundles() {
  const listEl = document.getElementById('curated-bundles-list');
  if (!listEl) return;

  listEl.innerHTML = state.bundles
    .map(
      (b) => `
      <article class="bundle-card">
        <div class="bundle-card__media">
          <img src="${b.image}" alt="${b.name}" loading="lazy" width="640" height="480" />
        </div>
        <div class="bundle-card__body">
          <span class="badge badge--ok" style="align-self: flex-start;">${b.badge}</span>
          <h3 class="bundle-card__title">${b.name}</h3>
          <p style="font-size: 0.75rem; color: var(--color-burgundy); font-weight: 500;">${b.subtitle}</p>
          <p style="font-size: var(--text-xs); color: var(--color-muted);">${b.description}</p>
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; margin-top: auto; padding-top: 0.5rem;">
            <div>
              <strong style="font-size: 1rem;">${formatMXN(b.bundlePriceMXN)}</strong>
              <span style="display: block; font-size: 0.68rem; color: var(--color-muted);">Incluye envío local sin costo</span>
            </div>
            <button type="button" class="btn btn-primary btn--sm" data-add-bundle="${b.id}">
              Agregar set
            </button>
          </div>
        </div>
      </article>
    `
    )
    .join('');

  listEl.querySelectorAll('[data-add-bundle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bundle = state.bundles.find((b) => b.id === btn.dataset.addBundle);
      if (!bundle) return;
      const pieces = bundle.productIds
        .map((id) => state.products.find((p) => p.id === id))
        .filter(Boolean);
      addMultipleToCart(pieces, bundle.name);
    });
  });
}

function renderCustomBundleBuilder() {
  const listEl = document.getElementById('bundle-builder-list');
  const countEl = document.getElementById('bundle-selected-count');
  const weightEl = document.getElementById('bundle-selected-weight');
  const totalEl = document.getElementById('bundle-selected-total');
  const statusEl = document.getElementById('bundle-shipping-status');
  const addBtn = document.getElementById('add-custom-bundle-btn');
  if (!listEl || !addBtn) return;

  const eligible = state.products.filter((p) => p.bundleEligible && p.stock > 0);

  const updateSummary = () => {
    const selectedProducts = eligible.filter((p) => state.selectedBundleIds.has(p.id));
    const totalMXN = selectedProducts.reduce((s, p) => s + p.priceMXN, 0);
    const totalWeight = selectedProducts.reduce((s, p) => s + p.weightGrams, 0).toFixed(1);

    countEl.textContent = String(selectedProducts.length);
    weightEl.textContent = `${totalWeight} g`;
    totalEl.textContent = formatMXN(totalMXN);

    const hasEnoughPieces = selectedProducts.length >= 2;
    addBtn.disabled = !hasEnoughPieces;

    const unlocked = totalMXN >= SITE_CONFIG.freeLocalShippingThresholdMXN;
    const progressScale = Math.min(
      1,
      Math.max(0, totalMXN / SITE_CONFIG.freeLocalShippingThresholdMXN)
    );
    const fillEl = document.getElementById('sets-shipping-fill');
    const meterEl = document.getElementById('sets-shipping-meter');
    if (fillEl) {
      fillEl.style.transform = `scaleX(${progressScale.toFixed(4)})`;
      fillEl.classList.toggle('is-complete', unlocked);
    }
    if (meterEl) {
      meterEl.classList.toggle('is-complete-pop', hasEnoughPieces && unlocked);
    }

    if (!hasEnoughPieces) {
      statusEl.style.color = 'var(--color-muted)';
      statusEl.textContent = 'Selecciona al menos 2 piezas para armar tu set personalizado.';
    } else if (unlocked) {
      statusEl.style.color = 'var(--color-ok)';
      statusEl.textContent =
        'Set listo: envío local sin costo en Cuernavaca desbloqueado y empaque incluido.';
    } else {
      const missing = SITE_CONFIG.freeLocalShippingThresholdMXN - totalMXN;
      statusEl.style.color = 'var(--color-muted)';
      statusEl.textContent = `Faltan ${formatMXN(missing)} para desbloquear envío local a domicilio sin costo (entrega presencial siempre sin costo).`;
    }
  };

  listEl.innerHTML = eligible
    .map((p) => {
      const checked = state.selectedBundleIds.has(p.id);
      return `
      <label class="bundle-option ${checked ? 'is-selected' : ''}" data-builder-row="${p.id}">
        <img src="${p.images.studio}" alt="${p.name}" class="bundle-option__img" loading="lazy" />
        <div>
          <strong style="display: block; font-size: 0.82rem;">${p.name}</strong>
          <span style="font-size: 0.7rem; color: var(--color-muted);">Ley .925 · ${p.weightGrams} g · ${formatMXN(p.priceMXN)}</span>
        </div>
        <input type="checkbox" value="${p.id}" ${checked ? 'checked' : ''} style="width: 18px; height: 18px; accent-color: var(--color-burgundy);" />
      </label>
    `;
    })
    .join('');

  listEl.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
    cb.addEventListener('change', () => {
      if (cb.checked) {
        state.selectedBundleIds.add(cb.value);
      } else {
        state.selectedBundleIds.delete(cb.value);
      }
      cb.closest('[data-builder-row]')?.classList.toggle('is-selected', cb.checked);
      updateSummary();
    });
  });

  addBtn.addEventListener('click', () => {
    const selectedProducts = eligible.filter((p) => state.selectedBundleIds.has(p.id));
    if (selectedProducts.length >= 2) {
      addMultipleToCart(selectedProducts, `Set personalizado (${selectedProducts.length} piezas)`);
    }
  });

  updateSummary();
}

function renderReviews() {
  const grid = document.getElementById('reviews-grid');
  if (!grid) return;

  grid.innerHTML = state.reviews
    .map(
      (rev) => `
      <article class="review-card">
        <img src="${rev.image}" alt="${rev.piecePurchased} — testimonio de ${rev.clientName}" class="review-card__img" loading="lazy" />
        <div class="review-card__body">
          <span class="eyebrow" style="font-size: 0.68rem;">${rev.piecePurchased}</span>
          <blockquote class="review-card__quote">"${rev.quote}"</blockquote>
          <div class="review-card__author">
            <strong>${rev.clientName}</strong> · ${rev.zone}<br />
            <span>${rev.verifiedHandle}</span>
          </div>
        </div>
      </article>
    `
    )
    .join('');
}

export function initCatalog(products, bundles, reviews, callbacks = {}) {
  state.products = products;
  state.bundles = bundles;
  state.reviews = reviews;
  onOpenProductModal = callbacks.onOpenProduct || (() => {});
  onCloseOverlays = callbacks.onCloseOverlays || (() => {});
  onNavigateView = callbacks.onNavigateView || (() => {});
  onRefreshReveals = callbacks.onRefreshReveals || (() => {});

  readFiltersFromUrl();
  renderCatalogGrid();
  renderCuratedBundles();
  renderCustomBundleBuilder();
  renderReviews();

  // Eventos de filtros desktop
  document.getElementById('filter-category')?.addEventListener('change', (e) => {
    state.filters.category = e.target.value;
    renderCatalogGrid();
  });
  document.getElementById('filter-style')?.addEventListener('change', (e) => {
    state.filters.style = e.target.value;
    renderCatalogGrid();
  });
  document.getElementById('filter-availability')?.addEventListener('change', (e) => {
    state.filters.availability = e.target.value;
    renderCatalogGrid();
  });
  document.getElementById('sort-catalog')?.addEventListener('change', (e) => {
    state.filters.sort = e.target.value;
    renderCatalogGrid();
  });

  document.querySelectorAll('[data-price-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.filters.price = btn.dataset.priceFilter;
      renderCatalogGrid();
    });
  });

  document.querySelectorAll('[data-price-quick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.priceQuick;
      state.filters.price = state.filters.price === target ? 'all' : target;
      renderCatalogGrid();
    });
  });

  document.getElementById('clear-filters-btn')?.addEventListener('click', resetFilters);
  document.getElementById('reset-category-btn')?.addEventListener('click', () => {
    resetFilters();
    document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' });
  });

  // Botones de franja visual de categorías
  document.querySelectorAll('[data-category-trigger]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setCategoryAndScroll(btn.dataset.categoryTrigger);
    });
  });

  // Bottom sheet móvil
  document.getElementById('m-apply-filters-btn')?.addEventListener('click', () => {
    state.filters.category = document.getElementById('m-filter-category').value;
    state.filters.price = document.getElementById('m-filter-price').value;
    state.filters.style = document.getElementById('m-filter-style').value;
    state.filters.availability = document.getElementById('m-filter-availability').value;
    state.filters.sort = document.getElementById('m-sort-catalog').value;
    onCloseOverlays();
    renderCatalogGrid();
  });

  document.getElementById('m-clear-filters-btn')?.addEventListener('click', () => {
    resetFilters();
    onCloseOverlays();
  });

  // Deep link directo a producto (?producto=PIC-HUG-001 o slug)
  const urlProduct = new URLSearchParams(window.location.search).get('producto');
  if (urlProduct) {
    const match = state.products.find(
      (p) => p.id.toLowerCase() === urlProduct.toLowerCase() || p.slug === urlProduct
    );
    if (match) onOpenProductModal(match);
  }
}
