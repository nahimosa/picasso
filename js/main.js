/* ==========================================================================
   JOYERÍA PICASSO — PUNTO DE ENTRADA PRINCIPAL, ROUTER DE VISTAS Y ANIMACIONES
   ========================================================================== */

import { SITE_CONFIG, buildWhatsAppUrl } from './config.js';
import { initCart, isWishlisted, renderCartDrawer, setCheckoutView } from './cart.js';
import { renderHybridCheckout } from './checkout.js';
import { initCatalog, renderSearchResults, setCategoryAndScroll } from './catalog.js';
import { renderProductModal } from './productModal.js';
import { initCustomOrdersForm } from './customOrders.js';
import { initCrmClubForm } from './crmClub.js';

let toastTimeoutId = null;
let revealObserver = null;
let activeView = 'inicio';

const VALID_VIEWS = new Set([
  'inicio',
  'catalogo',
  'sets',
  'pedidos-especiales',
  'plata-925',
  'cuernavaca',
]);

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

function initPreloader() {
  const preloader = document.getElementById('site-preloader');
  if (!preloader) return;
  const dismiss = () => {
    preloader.classList.add('is-done');
    setTimeout(() => preloader.remove(), 600);
  };
  setTimeout(dismiss, 520);
}

function initScrollProgress() {
  const header = document.getElementById('site-header');
  const progressWrap = document.getElementById('scroll-progress');
  const bar = document.getElementById('scroll-progress-bar');

  const update = () => {
    const scrolled = window.scrollY > 12;
    header?.classList.toggle('is-scrolled', scrolled);
    progressWrap?.classList.toggle('is-pinned', scrolled);

    if (bar) {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100)) : 0;
      bar.style.width = `${pct}%`;
    }
  };

  update();
  window.addEventListener('scroll', update, { passive: true });
}

function refreshRevealsInActiveView() {
  const activeSection = document.querySelector(`.view-section[data-view="${activeView}"]`);
  if (!activeSection) return;

  const elements = activeSection.querySelectorAll('[data-reveal]');
  if (!('IntersectionObserver' in window)) {
    elements.forEach((el) => el.classList.add('is-revealed'));
    return;
  }

  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );
  }

  elements.forEach((el) => {
    if (!el.classList.contains('is-revealed')) {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        requestAnimationFrame(() => el.classList.add('is-revealed'));
      } else {
        revealObserver.observe(el);
      }
    }
  });
}

function initHeroShowcase() {
  const container = document.getElementById('hero-showcase');
  if (!container) return;

  const slides = Array.from(container.querySelectorAll('.hero-slide'));
  const dots = Array.from(container.querySelectorAll('.hero-dot'));
  if (slides.length === 0) return;

  let current = 0;
  let timerId = null;

  const goToSlide = (index) => {
    current = (index + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle('is-active', i === current));
    dots.forEach((d, i) => d.classList.toggle('is-active', i === current));
  };

  const startAuto = () => {
    clearInterval(timerId);
    timerId = setInterval(() => goToSlide(current + 1), 6500);
  };

  dots.forEach((dot) => {
    dot.addEventListener('click', () => {
      goToSlide(Number(dot.dataset.slideTarget || 0));
      startAuto();
    });
  });

  container.addEventListener('mouseenter', () => clearInterval(timerId));
  container.addEventListener('mouseleave', startAuto);

  // Parallax sutil con puntero en desktop
  if (window.matchMedia('(hover: hover)').matches) {
    container.addEventListener('mousemove', (e) => {
      const rect = container.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      const activeImg = slides[current]?.querySelector('.hero__img');
      if (activeImg) {
        activeImg.style.transform = `scale(1.04) translate3d(${(-nx * 12).toFixed(1)}px, ${(-ny * 10).toFixed(1)}px, 0)`;
      }
    });
    container.addEventListener('mouseleave', () => {
      slides.forEach((s) => {
        const img = s.querySelector('.hero__img');
        if (img) img.style.transform = '';
      });
    });
  }

  startAuto();
}

function initPandoraCategorySplit() {
  const list = document.getElementById('pandora-cat-list');
  const stage = document.getElementById('pandora-preview-stage');
  const labelEl = document.getElementById('pandora-preview-label');
  const ctaEl = document.getElementById('pandora-preview-cta');
  if (!list || !stage) return;

  const items = Array.from(list.querySelectorAll('.pandora-cat-item'));
  const imgs = Array.from(stage.querySelectorAll('.pandora-preview__img'));

  const activatePreview = (btn) => {
    const idx = Number(btn.dataset.previewIndex || 0);
    const cat = btn.dataset.categoryTrigger || 'huggies';
    const name = btn.querySelector('.pandora-cat-item__name')?.textContent || 'Colección';

    items.forEach((item) => item.classList.toggle('is-active', item === btn));
    imgs.forEach((img, i) => img.classList.toggle('is-active', i === idx));

    if (labelEl) labelEl.textContent = `${name} · Plata Ley .925`;
    if (ctaEl) ctaEl.dataset.categoryTrigger = cat;
  };

  items.forEach((btn) => {
    btn.addEventListener('mouseenter', () => activatePreview(btn));
    btn.addEventListener('focus', () => activatePreview(btn));
  });
}

function switchView(viewName, options = {}) {
  const target = VALID_VIEWS.has(viewName) ? viewName : 'inicio';
  activeView = target;

  document.querySelectorAll('.view-section').forEach((sec) => {
    const match = sec.dataset.view === target;
    sec.hidden = !match;
    sec.classList.toggle('is-active', match);
  });

  document.querySelectorAll('.header-nav__link[data-route]').forEach((link) => {
    const isCurrent = link.dataset.route === target;
    link.classList.toggle('is-active', isCurrent);
    if (isCurrent) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  });

  if (!options.skipHashUpdate) {
    const nextHash = target === 'inicio' ? '' : `#${target}`;
    const searchPart = target === 'catalogo' ? window.location.search : '';
    const nextUrl = `${window.location.pathname}${searchPart}${nextHash}`;
    window.history.replaceState({}, '', nextUrl);
  }

  if (!options.skipScrollTop) {
    window.scrollTo({ top: 0, behavior: options.instantScroll ? 'auto' : 'smooth' });
  }

  refreshRevealsInActiveView();
}

function resolveInitialRoute() {
  const params = new URLSearchParams(window.location.search);
  if (
    params.has('categoria') ||
    params.has('precio') ||
    params.has('estilo') ||
    params.has('disponibilidad') ||
    params.has('orden')
  ) {
    return { view: 'catalogo', anchor: null };
  }

  const hash = window.location.hash.replace('#', '');
  if (VALID_VIEWS.has(hash)) {
    return { view: hash, anchor: null };
  }
  if (hash === 'testimonios') {
    return { view: 'cuernavaca', anchor: 'testimonios' };
  }
  if (hash === 'club-fechas') {
    return { view: 'inicio', anchor: 'club-fechas' };
  }
  return { view: 'inicio', anchor: null };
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

function setupAnnouncement() {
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
  initPreloader();
  initScrollProgress();
  setupAnnouncement();
  setupInteractiveEducation();
  initHeroShowcase();
  initPandoraCategorySplit();
  initCustomOrdersForm();
  initCrmClubForm();

  const { openOverlay, closeAll } = setupOverlayManager();

  // Delegación global para botones/enlaces de cambio de sección
  document.addEventListener('click', (e) => {
    const routeEl = e.target.closest('[data-route]');
    if (!routeEl) return;
    e.preventDefault();
    closeAll();
    switchView(routeEl.dataset.route);
  });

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
  } catch {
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
    onNavigateView: (view, opts) => switchView(view, opts),
    onRefreshReveals: refreshRevealsInActiveView,
  });

  // Activar ruta inicial según URL
  const initial = resolveInitialRoute();
  switchView(initial.view, { skipHashUpdate: true, instantScroll: true });
  if (initial.anchor) {
    setTimeout(() => {
      document.getElementById(initial.anchor)?.scrollIntoView({ behavior: 'smooth' });
    }, 120);
  }

  window.addEventListener('hashchange', () => {
    const next = resolveInitialRoute();
    switchView(next.view, { skipHashUpdate: true });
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

  document.querySelectorAll('[data-mobile-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeAll();
      setCategoryAndScroll(btn.dataset.mobileCat);
    });
  });
}

document.addEventListener('DOMContentLoaded', bootstrap);
