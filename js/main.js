/* ==========================================================================
   JOYERÍA PICASSO — PUNTO DE ENTRADA, SPLASH 3 FASES, ANIMACIONES Y ROUTER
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

const VIEW_TITLES = {
  inicio: 'Joyería Picasso | Joyería de Plata Ley .925 en Cuernavaca, Morelos',
  catalogo: 'Catálogo Plata Ley .925 | Joyería Picasso Cuernavaca',
  sets: 'Arma tu Set en Plata .925 | Joyería Picasso Cuernavaca',
  'pedidos-especiales': 'Pedidos Especiales de Taxco | Joyería Picasso',
  'plata-925': 'Autenticidad Plata Ley .925 y Cuidados | Joyería Picasso',
  cuernavaca: 'Entregas en Cuernavaca y Testimonios | Joyería Picasso',
};

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const isFinePointerDesktop = () =>
  window.matchMedia('(hover: hover) and (pointer: fine)').matches;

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

/* ==========================================================================
   1. TRANSICIÓN DE ENTRADA 3 FASES (SPLASH + SOLAPAMIENTO AL HERO)
   ========================================================================== */

function initPreloader() {
  const preloader = document.getElementById('site-preloader');
  const hero = document.getElementById('hero-showcase');
  const revealHeroEntrance = () => hero?.classList.add('hero-entrance-ready');

  if (!preloader) {
    revealHeroEntrance();
    return;
  }

  let seenBefore = false;
  try {
    seenBefore = sessionStorage.getItem(SITE_CONFIG.storageKeys.introSeen) === '1';
  } catch {
    seenBefore = false;
  }

  const cleanup = () => {
    if (preloader.classList.contains('is-removed')) return;
    preloader.classList.add('is-removed');
    preloader.hidden = true;
    preloader.remove();
    try {
      sessionStorage.setItem(SITE_CONFIG.storageKeys.introSeen, '1');
    } catch {
      // Ignorar si el navegador bloquea sessionStorage
    }
  };

  if (prefersReducedMotion()) {
    revealHeroEntrance();
    preloader.classList.add('is-dissolving');
    setTimeout(cleanup, 220);
    return;
  }

  preloader.addEventListener('transitionend', (e) => {
    if (e.target === preloader && e.propertyName === 'opacity') {
      cleanup();
    }
  });

  if (seenBefore) {
    // Visitas repetidas en la misma sesión: fundido rápido de 350ms
    preloader.classList.add('is-fast');
    setTimeout(() => {
      preloader.classList.add('is-dissolving');
      revealHeroEntrance();
    }, 180);
    setTimeout(cleanup, 650);
  } else {
    // Primera visita: Fase 1 (0–450ms) -> Fase 2 (550ms disolución 900ms + 700ms Hero solapado)
    setTimeout(() => {
      preloader.classList.add('is-dissolving');
    }, 550);
    setTimeout(revealHeroEntrance, 700);
    setTimeout(cleanup, 1650);
  }
}

/* ==========================================================================
   2. HEADER STICKY INTELIGENTE + PROGRESO DE LECTURA GPU (scaleX)
   ========================================================================== */

function isAnyOverlayOpen() {
  if (document.body.classList.contains('no-scroll')) return true;
  return Boolean(
    document.querySelector('.drawer.is-open, .modal.is-open, .bottom-sheet.is-open, .search-overlay.is-open')
  );
}

function initScrollAndStickyHeader() {
  const header = document.getElementById('site-header');
  const progressBar = document.getElementById('scroll-progress-bar');

  let lastScrollY = window.scrollY || 0;
  let accumUp = 0;
  let accumDown = 0;
  let ticking = false;

  const update = () => {
    ticking = false;
    const currentY = Math.max(0, window.scrollY || 0);
    const deltaY = currentY - lastScrollY;

    if (deltaY > 0) {
      accumDown += deltaY;
      accumUp = 0;
    } else if (deltaY < 0) {
      accumUp += Math.abs(deltaY);
      accumDown = 0;
    }

    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = docHeight > 0 ? Math.min(1, Math.max(0, currentY / docHeight)) : 0;
    if (progressBar) {
      progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }

    if (header) {
      header.classList.toggle('is-scrolled', currentY > 12);

      if (isAnyOverlayOpen() || currentY <= 120) {
        header.classList.remove('is-hidden', 'is-revealed-up');
      } else if (deltaY > 2 || accumDown > 8) {
        header.classList.add('is-hidden');
        header.classList.remove('is-revealed-up');
      } else if (deltaY < -2 || accumUp > 6) {
        header.classList.remove('is-hidden');
        header.classList.add('is-revealed-up');
      }
    }

    lastScrollY = currentY;
  };

  update();
  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true }
  );

  return { syncHeader: update };
}

/* ==========================================================================
   3. REVEALS Y VELO EDITORIAL AL SCROLL + PARALLAX EN ESCRITORIO
   ========================================================================== */

function refreshRevealsInActiveView() {
  const activeSection = document.querySelector(`.view-section[data-view="${activeView}"]`);
  if (!activeSection) return;

  const elements = activeSection.querySelectorAll('[data-reveal]');
  if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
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
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
  }

  elements.forEach((el) => {
    if (!el.classList.contains('is-revealed')) {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.94) {
        requestAnimationFrame(() => el.classList.add('is-revealed'));
      } else {
        revealObserver.observe(el);
      }
    }
  });
}

function initEditorialVeilsAndParallax() {
  const veilSections = Array.from(document.querySelectorAll('[data-veil-section]'));
  if (veilSections.length > 0) {
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      veilSections.forEach((sec) => sec.classList.add('is-veil-lifted'));
    } else {
      const veilObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-veil-lifted');
              veilObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.2 }
      );
      veilSections.forEach((sec) => veilObserver.observe(sec));
    }
  }

  // Parallax continuo +-24px solo en desktop con puntero fino
  if (!isFinePointerDesktop() || prefersReducedMotion()) return;

  const parallaxTargets = Array.from(document.querySelectorAll('.editorial-band__media'));
  if (parallaxTargets.length === 0) return;

  let rafPending = false;
  const applyParallax = () => {
    rafPending = false;
    if (activeView !== 'inicio') return;
    const vh = window.innerHeight || 1;
    parallaxTargets.forEach((media) => {
      const rect = media.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > vh) return;
      const progress = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
      const offsetY = Math.max(-24, Math.min(24, progress * -48));
      media.style.transform = `translate3d(0, ${offsetY.toFixed(1)}px, 0) scale(1.1)`;
    });
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(applyParallax);
      }
    },
    { passive: true }
  );
  applyParallax();
}

/* ==========================================================================
   4. HERO FULL-BLEED (SLIDES, PROGRESO GPU rAF, PAUSE/PLAY & VISIBILITY)
   ========================================================================== */

function initHeroShowcase() {
  const container = document.getElementById('hero-showcase');
  if (!container) return;

  const slides = Array.from(container.querySelectorAll('.hero-slide'));
  const dots = Array.from(container.querySelectorAll('.hero-dot'));
  const progressBar = document.getElementById('hero-progress-bar');
  const counterEl = document.getElementById('hero-counter');
  const pauseBtn = document.getElementById('hero-pause-btn');
  const pauseIcon = pauseBtn?.querySelector('[data-icon-pause]');
  const playIcon = pauseBtn?.querySelector('[data-icon-play]');

  if (slides.length === 0) return;

  const SLIDE_DURATION_MS = 7000;
  let current = 0;
  let elapsedMs = 0;
  let lastFrameTime = null;
  let rafId = null;
  let isUserPaused = prefersReducedMotion();
  let isHoverPaused = false;
  let isTabHidden = document.visibilityState === 'hidden';

  const pad2 = (n) => String(n).padStart(2, '0');

  const syncPauseUI = () => {
    const paused = isUserPaused || isHoverPaused || isTabHidden;
    container.classList.toggle('is-paused', paused);
    if (pauseBtn) {
      pauseBtn.setAttribute('aria-pressed', String(isUserPaused));
      pauseBtn.setAttribute(
        'aria-label',
        isUserPaused ? 'Reanudar presentación del Hero' : 'Pausar presentación del Hero'
      );
    }
    if (pauseIcon && playIcon) {
      pauseIcon.hidden = isUserPaused;
      playIcon.hidden = !isUserPaused;
    }
  };

  const renderProgress = () => {
    if (!progressBar) return;
    const ratio = isUserPaused && prefersReducedMotion() ? 1 : Math.min(1, elapsedMs / SLIDE_DURATION_MS);
    progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
  };

  const goToSlide = (index) => {
    current = (index + slides.length) % slides.length;
    elapsedMs = 0;
    slides.forEach((s, i) => s.classList.toggle('is-active', i === current));
    dots.forEach((d, i) => {
      const isCurrent = i === current;
      d.classList.toggle('is-active', isCurrent);
      d.setAttribute('aria-selected', String(isCurrent));
    });
    if (counterEl) {
      counterEl.textContent = `${pad2(current + 1)} / ${pad2(slides.length)}`;
    }
    renderProgress();
  };

  const step = (now) => {
    if (lastFrameTime === null) lastFrameTime = now;
    const dt = now - lastFrameTime;
    lastFrameTime = now;

    if (!isUserPaused && !isHoverPaused && !isTabHidden && activeView === 'inicio') {
      elapsedMs += dt;
      if (elapsedMs >= SLIDE_DURATION_MS) {
        goToSlide(current + 1);
      } else {
        renderProgress();
      }
    }

    rafId = requestAnimationFrame(step);
  };

  dots.forEach((dot) => {
    dot.addEventListener('click', () => {
      goToSlide(Number(dot.dataset.slideTarget || 0));
    });
  });

  pauseBtn?.addEventListener('click', () => {
    isUserPaused = !isUserPaused;
    syncPauseUI();
    renderProgress();
  });

  if (isFinePointerDesktop()) {
    container.addEventListener('mouseenter', () => {
      isHoverPaused = true;
      syncPauseUI();
    });
    container.addEventListener('mouseleave', () => {
      isHoverPaused = false;
      syncPauseUI();
    });
  }

  document.addEventListener('visibilitychange', () => {
    isTabHidden = document.visibilityState === 'hidden';
    if (!isTabHidden) lastFrameTime = performance.now();
    syncPauseUI();
  });

  syncPauseUI();
  goToSlide(0);
  if (!prefersReducedMotion()) {
    rafId = requestAnimationFrame(step);
  } else {
    renderProgress();
  }

  return () => cancelAnimationFrame(rafId);
}

/* ==========================================================================
   5. SELECTOR DUAL "COMPRA POR CATEGORÍA" (DESKTOP HOVER + MÓVIL SCROLL)
   ========================================================================== */

function initPandoraCategorySplit() {
  const list = document.getElementById('pandora-cat-list');
  const stage = document.getElementById('pandora-preview-stage');
  const labelEl = document.getElementById('pandora-preview-label');
  const ctaEl = document.getElementById('pandora-preview-cta');
  if (!list || !stage) return;

  const items = Array.from(list.querySelectorAll('.pandora-cat-item'));
  const imgs = Array.from(stage.querySelectorAll('.pandora-preview__img'));
  let mobileObserver = null;

  const activatePreview = (btn, withDim = true) => {
    if (!btn) return;
    const idx = Number(btn.dataset.previewIndex || 0);
    const cat = btn.dataset.categoryTrigger || 'huggies';
    const name = btn.querySelector('.pandora-cat-item__name')?.textContent || 'Colección';

    list.classList.toggle('has-active', withDim);
    items.forEach((item) => item.classList.toggle('is-active', item === btn));
    imgs.forEach((img, i) => img.classList.toggle('is-active', i === idx));

    if (labelEl) labelEl.textContent = `${name} · Plata Ley .925`;
    if (ctaEl) ctaEl.dataset.categoryTrigger = cat;
  };

  // Hover & Focus en escritorio
  items.forEach((btn) => {
    btn.addEventListener('mouseenter', () => {
      if (isFinePointerDesktop()) activatePreview(btn, true);
    });
    btn.addEventListener('focus', () => activatePreview(btn, true));
  });

  list.addEventListener('mouseleave', () => {
    if (isFinePointerDesktop()) {
      list.classList.remove('has-active');
    }
  });

  // Móvil/táctil: scroll-linked IntersectionObserver en banda central
  const bindMobileScrollObserver = () => {
    if (mobileObserver) {
      mobileObserver.disconnect();
      mobileObserver = null;
    }

    const useMobileScroll = !isFinePointerDesktop() || window.innerWidth < 1024;
    if (!useMobileScroll || !('IntersectionObserver' in window)) return;

    mobileObserver = new IntersectionObserver(
      (entries) => {
        if (activeView !== 'inicio') return;
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible) {
          activatePreview(visible.target, true);
        }
      },
      { rootMargin: '-46% 0px -32% 0px', threshold: 0 }
    );

    items.forEach((item) => mobileObserver.observe(item));
  };

  bindMobileScrollObserver();
  window.addEventListener('resize', bindMobileScrollObserver, { passive: true });
}

/* ==========================================================================
   6. ACORDEÓN DE FOOTER EN MÓVIL (< 768px)
   ========================================================================== */

function initFooterAccordions() {
  const columns = Array.from(document.querySelectorAll('.footer-col--accordion'));
  if (columns.length === 0) return;

  const mqDesktop = window.matchMedia('(min-width: 768px)');

  const syncByViewport = () => {
    const desktop = mqDesktop.matches;
    columns.forEach((col) => {
      const trigger = col.querySelector('.footer-col__trigger');
      const panel = col.querySelector('.footer-col__panel');
      if (!trigger || !panel) return;
      if (desktop) {
        trigger.setAttribute('aria-expanded', 'true');
        panel.hidden = false;
      } else {
        const expanded = trigger.dataset.userExpanded === 'true';
        trigger.setAttribute('aria-expanded', String(expanded));
        panel.hidden = !expanded;
      }
    });
  };

  columns.forEach((col) => {
    const trigger = col.querySelector('.footer-col__trigger');
    const panel = col.querySelector('.footer-col__panel');
    if (!trigger || !panel) return;

    trigger.addEventListener('click', () => {
      if (mqDesktop.matches) return;
      const isExpanded = trigger.getAttribute('aria-expanded') === 'true';
      const next = !isExpanded;
      trigger.dataset.userExpanded = String(next);
      trigger.setAttribute('aria-expanded', String(next));
      panel.hidden = !next;
    });
  });

  syncByViewport();
  mqDesktop.addEventListener?.('change', syncByViewport);
}

/* ==========================================================================
   7. ROUTER DE VISTAS, OVERLAYS Y EDUCACIÓN .925
   ========================================================================== */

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

  document.title = VIEW_TITLES[target] || VIEW_TITLES.inicio;

  const header = document.getElementById('site-header');
  header?.classList.remove('is-hidden');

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

function setupOverlayManager(onStateChange = () => {}) {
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
    document.querySelectorAll('#site-header [aria-expanded="true"]').forEach((btn) => {
      btn.setAttribute('aria-expanded', 'false');
    });
    onStateChange();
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
    onStateChange();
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
          onStateChange();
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

function updateCatalogHintForDevice() {
  const hint = document.getElementById('catalog-interaction-hint');
  if (!hint) return;
  hint.textContent = isFinePointerDesktop()
    ? 'Cada pieza muestra desde el primer vistazo su pureza, gramaje real y precio total en MXN. Pasa el cursor para verla puesta en piel.'
    : 'Cada pieza muestra desde el primer vistazo su pureza, gramaje real y precio total en MXN. Desliza o toca la foto para verla puesta en piel.';
}

async function bootstrap() {
  initPreloader();
  const { syncHeader } = initScrollAndStickyHeader();
  setupAnnouncement();
  setupInteractiveEducation();
  initHeroShowcase();
  initPandoraCategorySplit();
  initEditorialVeilsAndParallax();
  initFooterAccordions();
  updateCatalogHintForDevice();
  initCustomOrdersForm();
  initCrmClubForm();

  const { openOverlay, closeAll } = setupOverlayManager(syncHeader);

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
    if (grid && !grid.children.length) {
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
    syncHeader();
  };

  document.querySelector('[data-close-size-guide]')?.addEventListener('click', () => {
    if (!sizeGuideModal) return;
    sizeGuideModal.classList.remove('is-open');
    sizeGuideModal.hidden = true;
    if (productModal?.hidden) {
      document.getElementById('backdrop')?.classList.remove('is-open');
      document.body.classList.remove('no-scroll');
    }
    syncHeader();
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
