/* ==========================================================================
   JOYERÍA PICASSO — PUNTO DE ENTRADA PRINCIPAL
   ========================================================================== */

import { SITE_CONFIG, buildWhatsAppUrl } from './config.js';
import { initCart, isWishlisted, renderCartDrawer, setCheckoutView } from './cart.js';
import { renderHybridCheckout } from './checkout.js';
import { initCatalog, renderSearchResults, setCategoryAndScroll } from './catalog.js';
import { renderProductModal } from './productModal.js';
import { initCustomOrdersForm } from './customOrders.js';
import { initCrmClubForm } from './crmClub.js';

let toastTimeoutId = null;

function showToast(message, showBagAction = true) {
  const toast = document.getElementById('toast');
  const msgEl = document.getElementById('toast-message');
  const actionBtn = document.getElementById('toast-action');
  if (!toast || !msgEl) return;

  msgEl.textContent = message;
  if (actionBtn) actionBtn.hidden = !showBagAction;
  toast.classList.add('is-visible');

  clearTimeout(toastTimeoutId);
  toastTimeoutId = setTimeout(() => {
    toast.classList.remove('is-visible');
  }, 4200);
}

function setupOverlayManager() {
  const backdrop = document.getElementById('backdrop');
  const overlays = [
    document.getElementById('mobile-nav-drawer'),
    document.getElementById('search-overlay'),
    document.getElementById('mobile-filters-sheet'),
    document.getElementById('wishlist-drawer'),
    document.getElementById('cart-drawer'),
    document.getElementById('product-modal'),
    document.getElementById('size-guide-modal'),
  ].filter(Boolean);

  const closeAll = () => {
    overlays.forEach((el) => {
      el.classList.remove('is-open');
      el.hidden = true;
    });
    if (backdrop) {
      backdrop.classList.remove('is-open');
      backdrop.setAttribute('aria-hidden', 'true');
    }
    document.body.classList.remove('no-scroll');
    document.querySelectorAll('[aria-expanded="true"]').forEach((btn) => {
      btn.setAttribute('aria-expanded', 'false');
    });
  };

  const openOverlay = (el, triggerBtn = null) => {
    closeAll();
    if (!el) return;
    el.hidden = false;
    requestAnimationFrame(() => {
      el.classList.add('is-open');
    });
    if (backdrop) {
      backdrop.classList.add('is-open');
      backdrop.setAttribute('aria-hidden', 'false');
    }
    document.body.classList.add('no-scroll');
    if (triggerBtn) triggerBtn.setAttribute('aria-expanded', 'true');
  };

  backdrop?.addEventListener('click', closeAll);
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-close-overlay]')) {
      closeAll();
    }
  });
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') {
        const sizeModal = document.getElementById('size-guide-modal');
        const prodModal = document.getElementById('product-modal');
        if (sizeModal && !sizeModal.hidden && prodModal && !prodModal.hidden) {
          sizeModal.classList.remove('is-open');
          sizeModal.hidden = true;
          return;
        }
        closeAll();
      }
    },
    true
  );

  return { openOverlay, closeAll };
}

function setupHeaderAndAnnouncement() {
  const header = document.getElementById('site-header');
  const onScroll = () => {
    header?.classList.toggle('is-scrolled', window.scrollY > 12);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const textEl = document.getElementById('announcement-text');
  if (textEl && SITE_CONFIG.announcementMessages.length > 1) {
    let idx = 0;
    setInterval(() => {
      idx = (idx + 1) % SITE_CONFIG.announcementMessages.length;
      textEl.classList.add('is-fading');
      setTimeout(() => {
        textEl.textContent = SITE_CONFIG.announcementMessages[idx];
        textEl.classList.remove('is-fading');
      }, 240);
    }, 5200);
  }
}

function setupInteractiveEducation() {
  const stage = document.getElementById('hallmark-stage');
  const zoomBtn = document.getElementById('toggle-hallmark-zoom');
  const toggleZoom = () => {
    if (!stage || !zoomBtn) return;
    const zoomed = stage.classList.toggle('is-zoomed');
    zoomBtn.textContent = zoomed ? 'Restablecer vista' : 'Activar lupa macro';
  };
  stage?.addEventListener('click', toggleZoom);
  stage?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleZoom();
    }
  });
  zoomBtn?.addEventListener('click', toggleZoom);

  document.querySelectorAll('.accordion-trigger').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const expanded = trigger.getAttribute('aria-expanded') === 'true';
      const panel = trigger.nextElementSibling;
      trigger.setAttribute('aria-expanded', String(!expanded));
      const sign = trigger.querySelector('span:last-child');
      if (sign) sign.textContent = expanded ? '+' : '−';
      if (panel) panel.hidden = expanded;
    });
  });
}

async function bootstrap() {
  setupHeaderAndAnnouncement();
  setupInteractiveEducation();
  initCustomOrdersForm();
  initCrmClubForm();

  const { openOverlay, closeAll } = setupOverlayManager();

  // Enlace WhatsApp directo del footer desde config.js
  const footerWa = document.getElementById('footer-wa-link');
  if (footerWa) {
    footerWa.href = buildWhatsAppUrl(
      'Hola Joyería Picasso, me gustaría recibir asesoría sobre piezas en Plata Ley .925.'
    );
    footerWa.target = '_blank';
    footerWa.rel = 'noopener noreferrer';
  }

  let products = [];
  let bundles = [];
  let reviews = [];

  try {
    const [pRes, bRes, rRes] = await Promise.all([
      fetch('data/products.json'),
      fetch('data/bundles.json'),
      fetch('data/reviews.json'),
    ]);
    products = await pRes.json();
    bundles = await bRes.json();
    reviews = await rRes.json();
  } catch (err) {
    const grid = document.getElementById('catalog-grid');
    if (grid) {
      grid.innerHTML =
        '<p style="color: var(--color-muted);">Abre el proyecto con Live Server o servidor local para cargar el catálogo JSON.</p>';
    }
    return;
  }

  const sizeGuideModal = document.getElementById('size-guide-modal');
  const productModal = document.getElementById('product-modal');
  const cartDrawer = document.getElementById('cart-drawer');

  const openSizeGuide = () => {
    if (!sizeGuideModal) return;
    sizeGuideModal.hidden = false;
    requestAnimationFrame(() => sizeGuideModal.classList.add('is-open'));
    document.getElementById('backdrop')?.classList.add('is-open');
    document.body.classList.add('no-scroll');
  };

  document.querySelector('[data-close-size-guide]')?.addEventListener('click', () => {
    if (!sizeGuideModal) return;
    sizeGuideModal.classList.remove('is-open');
    sizeGuideModal.hidden = true;
    if (productModal?.hidden) {
      document.getElementById('backdrop')?.classList.remove('is-open');
      document.body.classList.remove('no-scroll');
    }
  });

  document.getElementById('open-size-guide-inline')?.addEventListener('click', openSizeGuide);
  document.getElementById('footer-size-guide-btn')?.addEventListener('click', openSizeGuide);

  const openProductDetail = (product) => {
    renderProductModal(product, {
      onAfterAdd: () => {
        openOverlay(cartDrawer, document.getElementById('open-cart-btn'));
      },
      onWishlistChange: () => {
        document.querySelectorAll(`[data-wish-toggle="${product.id}"]`).forEach((btn) => {
          btn.classList.toggle('is-active', isWishlisted(product.id));
        });
      },
      onOpenSizeGuide: openSizeGuide,
    });
    openOverlay(productModal);
  };

  initCart(products, {
    onOpenProduct: openProductDetail,
    onRenderCheckout: (snapshot, bodyEl, footerEl) =>
      renderHybridCheckout(snapshot, bodyEl, footerEl, (msg) => showToast(msg, false)),
    onShowToast: (msg) => showToast(msg, true),
  });

  initCatalog(products, bundles, reviews, {
    onOpenProduct: openProductDetail,
    onCloseOverlays: closeAll,
  });

  // Controles de Header, Toast y Drawers
  document.getElementById('open-mobile-menu')?.addEventListener('click', (e) => {
    openOverlay(document.getElementById('mobile-nav-drawer'), e.currentTarget);
  });

  document.getElementById('open-search-btn')?.addEventListener('click', (e) => {
    openOverlay(document.getElementById('search-overlay'), e.currentTarget);
    renderSearchResults('');
    setTimeout(() => document.getElementById('search-input')?.focus(), 120);
  });

  document.getElementById('search-input')?.addEventListener('input', (e) => {
    renderSearchResults(e.target.value);
  });

  document.getElementById('open-wishlist-btn')?.addEventListener('click', (e) => {
    openOverlay(document.getElementById('wishlist-drawer'), e.currentTarget);
  });

  document.getElementById('open-cart-btn')?.addEventListener('click', (e) => {
    setCheckoutView(false);
    renderCartDrawer();
    openOverlay(cartDrawer, e.currentTarget);
  });

  document.getElementById('toast-action')?.addEventListener('click', () => {
    setCheckoutView(false);
    renderCartDrawer();
    openOverlay(cartDrawer, document.getElementById('open-cart-btn'));
  });

  document.getElementById('open-mobile-filters')?.addEventListener('click', (e) => {
    openOverlay(document.getElementById('mobile-filters-sheet'), e.currentTarget);
  });

  document.querySelectorAll('.mobile-nav-link').forEach((link) => {
    link.addEventListener('click', closeAll);
  });

  document.querySelectorAll('[data-mobile-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeAll();
      setCategoryAndScroll(btn.dataset.mobileCat);
    });
  });
}

document.addEventListener('DOMContentLoaded', bootstrap);
