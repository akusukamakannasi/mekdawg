/* ==========================================================================
   CRUNCHBITE — Multi-Page Application, Smooth Scroll & Cart State Engine
   ========================================================================== */

(() => {
  'use strict';

  const DATA = window.CRUNCHBITE_DATA;
  if (!DATA) {
    throw new Error('CRUNCHBITE_DATA is missing. Ensure js/menu-data.js is loaded before js/app.js.');
  }

  const {
    ROUTES,
    CATEGORIES,
    PROMO_CODES,
    CUSTOMIZATION_BY_CATEGORY,
    MENU_ITEMS
  } = DATA;

  /* ---------- 1. CONSTANTS & CONFIG ---------- */
  const STORAGE_KEY = 'crunchbite_street_state_v2';
  const TAX_RATE = 0.10;
  const DELIVERY_FEE = 10000;
  const FREE_DELIVERY_THRESHOLD = 100000;
  const MAX_NOTES_LENGTH = 120;
  const FALLBACK_IMAGE =
    'data:image/svg+xml;charset=UTF-8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">' +
      '<rect width="400" height="300" fill="#EDE7DA"/>' +
      '<text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#161616" font-family="monospace" font-size="18" font-weight="bold">CRUNCHBITE</text>' +
      '</svg>'
    );

  const ORDER_TRACKER_STAGES = [
    {
      title: 'Order Confirmed',
      detail: 'Kitchen ticket printed & queued',
      icon: 'check-circle-2'
    },
    {
      title: 'Sizzling on the Grill',
      detail: 'Patties smashed & chicken crisping',
      icon: 'flame'
    },
    {
      title: 'Packing Your Feast',
      detail: 'Sealing heat-locked street box',
      icon: 'package'
    },
    {
      title: 'Ready for Pickup / Out for Delivery',
      detail: 'Hot & en route from Senopati HQ',
      icon: 'bike'
    }
  ];

  const QUICK_FILTER_CHIPS = [
    { id: 'bestseller', label: 'Bestsellers', icon: 'award' },
    { id: 'spicy', label: 'Spicy Only', icon: 'flame' },
    { id: 'budget', label: 'Budget Picks', icon: 'coins' },
    { id: 'new', label: 'New Drops', icon: 'sparkles' }
  ];

  /* ---------- 2. SINGLE SOURCE OF TRUTH STATE ---------- */
  const state = {
    route: 'home',
    menu: MENU_ITEMS,
    filters: {
      search: '',
      category: 'all',
      sort: 'popular',
      tags: []
    },
    modal: {
      isOpen: false,
      productId: null,
      sizeId: null,
      spiceId: null,
      toppingIds: [],
      notes: '',
      quantity: 1
    },
    cart: [],
    promoCode: null,
    promoMeta: null,
    promoFeedback: {
      type: null,
      message: ''
    },
    ui: {
      isCartOpen: false,
      isReceiptOpen: false,
      isMobileMenuOpen: false,
      isCheckingOut: false
    },
    receipt: null
  };

  /* ---------- 3. DOM REFERENCES ---------- */
  const els = {
    navbar: document.getElementById('navbar'),
    scrollProgressBar: document.getElementById('scrollProgressBar'),
    backToTopBtn: document.getElementById('backToTopBtn'),
    pageStage: document.getElementById('pageStage'),
    curtainLayerAccent: document.getElementById('curtainLayerAccent'),
    curtainLayerInk: document.getElementById('curtainLayerInk'),
    curtainRouteLabel: document.getElementById('curtainRouteLabel'),
    desktopNav: document.getElementById('desktopNav'),
    mobileMenuToggleBtn: document.getElementById('mobileMenuToggleBtn'),
    mobileMenuIcon: document.getElementById('mobileMenuIcon'),
    mobileMenuDrawer: document.getElementById('mobileMenuDrawer'),
    mobileMenuPanel: document.getElementById('mobileMenuPanel'),

    // Pages
    pageHome: document.getElementById('page-home'),
    pageMenu: document.getElementById('page-menu'),
    pageDeals: document.getElementById('page-deals'),
    pageLocations: document.getElementById('page-locations'),
    homeFeaturedGrid: document.getElementById('homeFeaturedGrid'),

    // Menu Controls
    menuGrid: document.getElementById('menuGrid'),
    combosGrid: document.getElementById('combosGrid'),
    categoryTabs: document.getElementById('categoryTabs'),
    quickFilterChips: document.getElementById('quickFilterChips'),
    searchInput: document.getElementById('searchInput'),
    clearSearchBtn: document.getElementById('clearSearchBtn'),
    sortSelect: document.getElementById('sortSelect'),
    resultsCount: document.getElementById('resultsCount'),

    // Modal
    customizeModal: document.getElementById('customizeModal'),
    customizeModalCard: document.getElementById('customizeModalCard'),
    modalCategoryBadge: document.getElementById('modalCategoryBadge'),
    modalProductImage: document.getElementById('modalProductImage'),
    modalProductTitle: document.getElementById('modalProductTitle'),
    modalProductDesc: document.getElementById('modalProductDesc'),
    modalBasePrice: document.getElementById('modalBasePrice'),
    modalSizeHeading: document.getElementById('modalSizeHeading'),
    modalSpiceHeading: document.getElementById('modalSpiceHeading'),
    modalToppingsHeading: document.getElementById('modalToppingsHeading'),
    modalSizesContainer: document.getElementById('modalSizesContainer'),
    modalSpicesContainer: document.getElementById('modalSpicesContainer'),
    modalToppingsContainer: document.getElementById('modalToppingsContainer'),
    modalNotesInput: document.getElementById('modalNotesInput'),
    modalNotesCount: document.getElementById('modalNotesCount'),
    modalQtyMinusBtn: document.getElementById('modalQtyMinusBtn'),
    modalQtyValue: document.getElementById('modalQtyValue'),
    modalUnitPrice: document.getElementById('modalUnitPrice'),
    modalTotalPrice: document.getElementById('modalTotalPrice'),
    modalSubmitBtnPrice: document.getElementById('modalSubmitBtnPrice'),

    // Cart
    openCartBtn: document.getElementById('openCartBtn'),
    cartBadgeCount: document.getElementById('cartBadgeCount'),
    cartDrawer: document.getElementById('cartDrawer'),
    cartBackdrop: document.getElementById('cartBackdrop'),
    cartPanel: document.getElementById('cartPanel'),
    cartHeaderCount: document.getElementById('cartHeaderCount'),
    clearCartBtn: document.getElementById('clearCartBtn'),
    cartItemsContainer: document.getElementById('cartItemsContainer'),
    cartUpsellContainer: document.getElementById('cartUpsellContainer'),
    promoCodeInput: document.getElementById('promoCodeInput'),
    promoFeedbackBox: document.getElementById('promoFeedbackBox'),
    promoFeedbackText: document.getElementById('promoFeedbackText'),
    removePromoBtn: document.getElementById('removePromoBtn'),
    summarySubtotal: document.getElementById('summarySubtotal'),
    summaryDiscountRow: document.getElementById('summaryDiscountRow'),
    summaryDiscountLabel: document.getElementById('summaryDiscountLabel'),
    summaryDiscount: document.getElementById('summaryDiscount'),
    summaryTax: document.getElementById('summaryTax'),
    summaryDelivery: document.getElementById('summaryDelivery'),
    summaryGrandTotal: document.getElementById('summaryGrandTotal'),
    checkoutBtn: document.getElementById('checkoutBtn'),

    // Receipt & Live Order Tracker
    receiptModal: document.getElementById('receiptModal'),
    receiptModalCard: document.getElementById('receiptModalCard'),
    receiptBody: document.getElementById('receiptBody'),

    // Toast
    toastEl: document.getElementById('toastEl'),
    toastIconBox: document.getElementById('toastIconBox'),
    toastMessage: document.getElementById('toastMessage')
  };

  /* ---------- 4. PURE HELPERS & SELECTORS ---------- */
  function formatRupiah(amount) {
    const safeAmount = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
    return 'Rp ' + new Intl.NumberFormat('id-ID').format(safeAmount);
  }

  function sanitizeQty(val) {
    const parsed = Number.parseInt(val, 10);
    if (!Number.isFinite(parsed) || Number.isNaN(parsed) || parsed < 1) {
      return 1;
    }
    return Math.min(parsed, 99);
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function prefersReducedMotion() {
    return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function findProductById(id) {
    const numericId = Number(id);
    return state.menu.find((p) => p.id === numericId) || null;
  }

  function getOptionSetForProduct(product) {
    if (!product) return CUSTOMIZATION_BY_CATEGORY.burger;
    return CUSTOMIZATION_BY_CATEGORY[product.category] || CUSTOMIZATION_BY_CATEGORY.burger;
  }

  function matchesQuickChip(item, chipId) {
    if (chipId === 'bestseller') return item.badge === 'Bestseller' || item.popularity >= 95;
    if (chipId === 'spicy') return Boolean(item.isSpicy) || item.badge === 'Spicy';
    if (chipId === 'budget') return Boolean(item.isBudget) || item.price <= 35000;
    if (chipId === 'new') return item.badge === 'New';
    return true;
  }

  function getFilteredMenu() {
    const query = state.filters.search.trim().toLowerCase();
    const category = state.filters.category;
    const sort = state.filters.sort;
    const activeTags = state.filters.tags;

    const filtered = state.menu.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (activeTags.length > 0 && !activeTags.every((tag) => matchesQuickChip(item, tag))) {
        return false;
      }
      if (!query) return true;
      const haystack = `${item.name} ${item.description} ${item.categoryLabel} ${item.badge || ''}`.toLowerCase();
      return haystack.includes(query);
    });

    const sorted = [...filtered];
    if (sort === 'price-asc') {
      sorted.sort((a, b) => a.price - b.price || a.id - b.id);
    } else if (sort === 'price-desc') {
      sorted.sort((a, b) => b.price - a.price || a.id - b.id);
    } else {
      sorted.sort((a, b) => b.popularity - a.popularity || a.id - b.id);
    }
    return sorted;
  }

  function calculateModalPricing() {
    const product = findProductById(state.modal.productId);
    if (!product) return { unitPrice: 0, totalPrice: 0 };

    const optSet = getOptionSetForProduct(product);
    const sizeObj = optSet.sizes.find((s) => s.id === state.modal.sizeId) || optSet.sizes[0];
    const toppingsTotal = state.modal.toppingIds.reduce((sum, tId) => {
      const top = optSet.toppings.find((t) => t.id === tId);
      return sum + (top ? top.addPrice : 0);
    }, 0);

    const unitPrice = product.price + sizeObj.addPrice + toppingsTotal;
    const qty = sanitizeQty(state.modal.quantity);
    return {
      unitPrice,
      totalPrice: unitPrice * qty
    };
  }

  function getActivePromoObj() {
    if (!state.promoCode) return null;
    if (state.promoMeta && state.promoMeta.code === state.promoCode) {
      return state.promoMeta;
    }
    return PROMO_CODES[state.promoCode] || null;
  }

  function calculateCartSummary() {
    const totalItems = state.cart.reduce((sum, item) => sum + sanitizeQty(item.quantity), 0);
    const subtotal = state.cart.reduce((sum, item) => sum + item.unitPrice * sanitizeQty(item.quantity), 0);

    const promoObj = getActivePromoObj();
    const minOrder = promoObj && Number.isFinite(promoObj.min_order) ? promoObj.min_order : 0;
    const discount = promoObj && subtotal >= minOrder ? Math.round(subtotal * promoObj.rate) : 0;
    const afterDiscount = Math.max(0, subtotal - discount);
    const tax = subtotal > 0 ? Math.round(afterDiscount * TAX_RATE) : 0;
    const delivery = subtotal === 0 ? 0 : (subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE);
    const grandTotal = afterDiscount + tax + delivery;

    return {
      totalItems,
      subtotal,
      promoObj,
      discount,
      tax,
      delivery,
      isFreeDelivery: subtotal >= FREE_DELIVERY_THRESHOLD && subtotal > 0,
      grandTotal
    };
  }

  function buildVariantSignature(productId, sizeId, spiceId, toppingIds, notes) {
    const sortedToppings = [...toppingIds].sort().join(',');
    const normalizedNotes = (notes || '').trim().toLowerCase();
    return `${productId}__${sizeId}__${spiceId}__${sortedToppings}__${normalizedNotes}`;
  }

  function getCartUpsellItem() {
    if (state.cart.length === 0) return null;

    const cartProductIds = new Set(state.cart.map((i) => i.productId));
    const cartCategories = new Set(
      state.cart
        .map((i) => findProductById(i.productId))
        .filter(Boolean)
        .map((p) => p.category)
    );

    // If customer doesn't have a side or combo yet, recommend top side
    if (!cartCategories.has('sides') && !cartCategories.has('combo')) {
      const sidePick = state.menu
        .filter((m) => m.category === 'sides' && !cartProductIds.has(m.id))
        .sort((a, b) => b.popularity - a.popularity)[0];
      if (sidePick) return { item: sidePick, reason: 'Add Crispy Sides' };
    }

    // If customer doesn't have a drink/shake yet, recommend top shake/drink
    if (!cartCategories.has('drinks')) {
      const drinkPick = state.menu
        .filter((m) => m.category === 'drinks' && !cartProductIds.has(m.id))
        .sort((a, b) => b.popularity - a.popularity)[0];
      if (drinkPick) return { item: drinkPick, reason: 'Pair With A Cold Shake' };
    }

    // Otherwise recommend top unadded side/drink treat
    const fallbackPick = state.menu
      .filter((m) => (m.category === 'sides' || m.category === 'drinks') && !cartProductIds.has(m.id))
      .sort((a, b) => b.popularity - a.popularity)[0];

    return fallbackPick ? { item: fallbackPick, reason: 'Complete Your Meal' } : null;
  }

  /* ---------- 5. SMOOTH SCROLL ENGINE (LENIS + RAF FALLBACK) & SCROLL POLISH ---------- */
  let lenisInstance = null;
  let scrollRafId = null;
  let revealObserver = null;

  function updateScrollDrivenUI(scrollY, scrollLimit) {
    const maxScroll = Math.max(
      1,
      Number.isFinite(scrollLimit) && scrollLimit > 0
        ? scrollLimit
        : (document.documentElement ? document.documentElement.scrollHeight - window.innerHeight : 1)
    );
    const currentY = Math.max(0, Number.isFinite(scrollY) ? scrollY : (window.scrollY || 0));
    const progress = Math.min(1, Math.max(0, currentY / maxScroll));

    if (els.scrollProgressBar) {
      els.scrollProgressBar.style.transform = `scaleX(${progress.toFixed(4)})`;
    }

    if (els.navbar) {
      els.navbar.classList.toggle('is-scrolled', currentY > 18);
    }

    if (els.backToTopBtn) {
      els.backToTopBtn.classList.toggle('is-visible', currentY > 340);
    }
  }

  function initSmoothScroll() {
    if (typeof window.Lenis === 'function' && !prefersReducedMotion()) {
      lenisInstance = new window.Lenis({
        duration: 1.05,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        touchMultiplier: 1.4
      });

      lenisInstance.on('scroll', ({ scroll, limit }) => {
        updateScrollDrivenUI(scroll, limit);
      });

      const rafLoop = (time) => {
        if (lenisInstance) {
          lenisInstance.raf(time);
        }
        scrollRafId = window.requestAnimationFrame(rafLoop);
      };
      scrollRafId = window.requestAnimationFrame(rafLoop);
    } else {
      window.addEventListener(
        'scroll',
        () => {
          updateScrollDrivenUI(window.scrollY || 0);
        },
        { passive: true }
      );
    }
    updateScrollDrivenUI(window.scrollY || 0);
  }

  function smoothScrollToTop({ immediate = false } = {}) {
    if (lenisInstance && !immediate && !prefersReducedMotion()) {
      lenisInstance.scrollTo(0, { duration: 0.9 });
      return;
    }
    if (lenisInstance && immediate) {
      lenisInstance.scrollTo(0, { immediate: true });
    }
    if (typeof window.scrollTo === 'function') {
      window.scrollTo({
        top: 0,
        behavior: immediate || prefersReducedMotion() ? 'auto' : 'smooth'
      });
    }
    updateScrollDrivenUI(0);
  }

  function tagEditorialReveals() {
    const candidates = [
      document.querySelector('#page-home .py-16 .flex.flex-col'),
      document.querySelector('#page-deals .bg-chili'),
      document.querySelector('#page-locations .border-t-2 .lg\\:col-span-5')
    ];
    candidates.forEach((el) => {
      if (!el) return;
      el.classList.add('reveal-on-scroll');
      el.setAttribute('data-reveal', '');
    });
    document.querySelectorAll('.reveal-on-scroll').forEach((el) => {
      el.setAttribute('data-reveal', '');
    });
  }

  function observeRevealElements(container, { resetBelowFold = false } = {}) {
    if (revealObserver) {
      revealObserver.disconnect();
      revealObserver = null;
    }

    const activePage =
      container ||
      document.querySelector(`[data-page="${state.route}"]`) ||
      document;
    const targets = activePage.querySelectorAll('[data-reveal], .reveal-on-scroll');
    if (!targets || targets.length === 0) return;

    if (prefersReducedMotion() || typeof window.IntersectionObserver !== 'function') {
      targets.forEach((el) => {
        el.style.setProperty('--reveal-delay', '0ms');
        el.classList.add('is-revealed');
      });
      return;
    }

    const vh = window.innerHeight || 800;

    targets.forEach((el, idx) => {
      el.style.setProperty('--reveal-delay', `${(idx % 6) * 70}ms`);
      const rect = el.getBoundingClientRect();
      const isVisibleOnLoad = rect.top < vh - 30 && rect.bottom > 0;
      if (isVisibleOnLoad) {
        el.classList.add('is-revealed');
      } else if (resetBelowFold && rect.top >= vh) {
        el.classList.remove('is-revealed');
      }
    });

    revealObserver = new window.IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
          } else if (entry.boundingClientRect && entry.boundingClientRect.top > 0) {
            entry.target.classList.remove('is-revealed');
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -50px 0px'
      }
    );

    targets.forEach((el) => {
      revealObserver.observe(el);
    });
  }

  function syncBodyScroll() {
    const shouldLock =
      state.modal.isOpen ||
      state.ui.isCartOpen ||
      state.ui.isReceiptOpen ||
      state.ui.isMobileMenuOpen;

    if (shouldLock) {
      document.body.classList.add('overflow-hidden');
      if (lenisInstance) lenisInstance.stop();
    } else {
      document.body.classList.remove('overflow-hidden');
      if (lenisInstance) lenisInstance.start();
    }
  }

  let mobileDrawerHideTimer = null;
  function openMobileMenu() {
    if (mobileDrawerHideTimer) {
      clearTimeout(mobileDrawerHideTimer);
      mobileDrawerHideTimer = null;
    }
    state.ui.isMobileMenuOpen = true;
    els.mobileMenuToggleBtn.setAttribute('aria-expanded', 'true');
    if (els.mobileMenuIcon) {
      els.mobileMenuIcon.setAttribute('data-lucide', 'x');
    }
    if (els.mobileMenuDrawer) {
      els.mobileMenuDrawer.classList.remove('hidden');
      requestAnimationFrame(() => {
        els.mobileMenuPanel.classList.add('is-open');
      });
    }
    syncBodyScroll();
    refreshIcons();
  }

  function closeMobileMenu({ immediate = false } = {}) {
    if (!state.ui.isMobileMenuOpen && els.mobileMenuDrawer && els.mobileMenuDrawer.classList.contains('hidden')) {
      return;
    }
    state.ui.isMobileMenuOpen = false;
    els.mobileMenuToggleBtn.setAttribute('aria-expanded', 'false');
    if (els.mobileMenuIcon) {
      els.mobileMenuIcon.setAttribute('data-lucide', 'menu');
    }
    if (els.mobileMenuPanel) {
      els.mobileMenuPanel.classList.remove('is-open');
    }
    if (els.mobileMenuDrawer) {
      if (immediate || prefersReducedMotion()) {
        els.mobileMenuDrawer.classList.add('hidden');
      } else {
        mobileDrawerHideTimer = setTimeout(() => {
          if (!state.ui.isMobileMenuOpen) {
            els.mobileMenuDrawer.classList.add('hidden');
          }
        }, 220);
      }
    }
    syncBodyScroll();
    refreshIcons();
  }

  /* ---------- 6. MULTI-PAGE ROUTER & CURTAIN TRANSITIONS ---------- */
  function parseHashRoute(hashStr = window.location.hash) {
    const cleaned = String(hashStr || '')
      .replace(/^#\/?/, '')
      .trim()
      .toLowerCase();

    if (!cleaned || cleaned === 'home') return 'home';
    if (cleaned === 'menu') return 'menu';
    if (cleaned === 'deals' || cleaned === 'combos') return 'deals';
    if (cleaned === 'locations' || cleaned === 'story') return 'locations';
    return 'home';
  }

  let transitionTimers = [];
  let transitionToken = 0;

  function clearTransitionTimers() {
    transitionTimers.forEach((id) => clearTimeout(id));
    transitionTimers = [];
  }

  function resetCurtainPositionInstant() {
    [els.curtainLayerAccent, els.curtainLayerInk].forEach((layer) => {
      if (!layer) return;
      layer.style.transition = 'none';
      layer.style.transform = 'translate3d(0, 105%, 0)';
    });
  }

  function applyRouteStateToDOM(route) {
    state.route = route;
    const meta = ROUTES[route] || ROUTES.home;
    document.title = meta.title;

    const pages = [els.pageHome, els.pageMenu, els.pageDeals, els.pageLocations];
    pages.forEach((pageEl) => {
      if (!pageEl) return;
      const isMatch = pageEl.dataset.page === route;
      pageEl.classList.toggle('hidden', !isMatch);
    });

    renderNavbarActive();
  }

  function animateIncomingPageBlocks(route) {
    const activePage = document.querySelector(`[data-page="${route}"]`);
    if (!activePage) return;

    const blocks = activePage.querySelectorAll('.page-enter-block');
    if (prefersReducedMotion()) {
      blocks.forEach((b) => b.classList.remove('is-entering'));
      observeRevealElements(activePage, { resetBelowFold: true });
      return;
    }
    blocks.forEach((b) => b.classList.add('is-entering'));
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        blocks.forEach((b) => b.classList.remove('is-entering'));
        observeRevealElements(activePage, { resetBelowFold: true });
      });
    });
  }

  function renderNavbarActive() {
    els.desktopNav.querySelectorAll('[data-nav-link]').forEach((link) => {
      const isActive = link.dataset.navLink === state.route;
      link.setAttribute('aria-current', isActive ? 'page' : 'false');
      if (isActive) {
        link.className = 'px-4 py-2 font-heading font-bold text-sm uppercase tracking-wide bg-mustard border-2 border-ink shadow-hard-xs transition-all';
      } else {
        link.className = 'px-4 py-2 font-heading font-bold text-sm uppercase tracking-wide hover:bg-mustard border-2 border-transparent hover:border-ink transition-all';
      }
    });

    els.mobileMenuPanel.querySelectorAll('[data-nav-link]').forEach((link) => {
      const isActive = link.dataset.navLink === state.route;
      link.setAttribute('aria-current', isActive ? 'page' : 'false');
      if (isActive) {
        link.className = 'mobile-nav-link flex items-center justify-between min-h-[48px] px-4 py-3 bg-mustard border-2 border-ink shadow-hard-xs font-heading font-bold text-sm uppercase';
      } else {
        link.className = 'mobile-nav-link flex items-center justify-between min-h-[48px] px-4 py-3 bg-white border-2 border-ink shadow-hard-xs font-heading font-bold text-sm uppercase';
      }
    });
  }

  function transitionToRoute(nextRoute, { instant = false } = {}) {
    const targetRoute = ROUTES[nextRoute] ? nextRoute : 'home';

    if (state.ui.isMobileMenuOpen) {
      closeMobileMenu({ immediate: true });
    }

    if (instant || prefersReducedMotion()) {
      clearTransitionTimers();
      resetCurtainPositionInstant();
      els.pageStage.classList.remove('is-exiting');
      applyRouteStateToDOM(targetRoute);
      smoothScrollToTop({ immediate: true });
      animateIncomingPageBlocks(targetRoute);
      refreshIcons();
      return;
    }

    if (state.route === targetRoute) {
      smoothScrollToTop();
      return;
    }

    clearTransitionTimers();
    const myToken = ++transitionToken;
    els.curtainRouteLabel.textContent = ROUTES[targetRoute].curtainLabel;

    resetCurtainPositionInstant();
    els.curtainLayerAccent.getBoundingClientRect();

    els.pageStage.classList.add('is-exiting');
    els.curtainLayerAccent.style.transition = 'transform 165ms cubic-bezier(0.77, 0, 0.175, 1)';
    els.curtainLayerAccent.style.transform = 'translate3d(0, 0%, 0)';

    els.curtainLayerInk.style.transition = 'transform 190ms cubic-bezier(0.77, 0, 0.175, 1) 25ms';
    els.curtainLayerInk.style.transform = 'translate3d(0, 0%, 0)';

    const swapTimer = setTimeout(() => {
      if (myToken !== transitionToken) return;
      applyRouteStateToDOM(targetRoute);
      smoothScrollToTop({ immediate: true });
      els.pageStage.classList.remove('is-exiting');
      animateIncomingPageBlocks(targetRoute);
      refreshIcons();

      const revealTimer = setTimeout(() => {
        if (myToken !== transitionToken) return;
        els.curtainLayerInk.style.transition = 'transform 200ms cubic-bezier(0.77, 0, 0.175, 1)';
        els.curtainLayerInk.style.transform = 'translate3d(0, -105%, 0)';

        els.curtainLayerAccent.style.transition = 'transform 210ms cubic-bezier(0.77, 0, 0.175, 1) 30ms';
        els.curtainLayerAccent.style.transform = 'translate3d(0, -105%, 0)';

        const cleanupTimer = setTimeout(() => {
          if (myToken !== transitionToken) return;
          resetCurtainPositionInstant();
        }, 250);
        transitionTimers.push(cleanupTimer);
      }, 25);
      transitionTimers.push(revealTimer);
    }, 205);

    transitionTimers.push(swapTimer);
  }

  function navigateTo(route) {
    const normalized = ROUTES[route] ? route : 'home';
    const targetHash = `#/${normalized}`;
    if (window.location.hash === targetHash) {
      if (state.route !== normalized) {
        transitionToRoute(normalized);
      } else {
        smoothScrollToTop();
      }
      return;
    }
    window.location.hash = targetHash;
  }

  /* ---------- 7. PERSISTENCE (LOCALSTORAGE) ---------- */
  function saveStateToStorage() {
    try {
      const payload = {
        cart: state.cart,
        promoCode: state.promoCode,
        promoMeta: state.promoMeta
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {
      // Safe fallback when storage is unavailable
    }
  }

  function revalidateStoredCartAgainstMenu() {
    if (!Array.isArray(state.cart) || state.cart.length === 0) return;
    const sanitizedCart = [];
    for (const entry of state.cart) {
      if (!entry || typeof entry !== 'object') continue;
      const product = findProductById(entry.productId);
      if (!product) continue;

      const optSet = getOptionSetForProduct(product);
      const sizeObj = optSet.sizes.find((s) => s.id === entry.sizeId) || optSet.sizes[0];
      const spiceObj = optSet.spices.find((s) => s.id === entry.spiceId) || optSet.spices[0];
      const validToppingIds = Array.isArray(entry.toppingIds)
        ? entry.toppingIds.filter((tId) => optSet.toppings.some((t) => t.id === tId))
        : [];
      const notes = typeof entry.notes === 'string' ? entry.notes.slice(0, MAX_NOTES_LENGTH) : '';
      const qty = sanitizeQty(entry.quantity);

      const toppingsCost = validToppingIds.reduce((sum, tId) => {
        const t = optSet.toppings.find((x) => x.id === tId);
        return sum + (t ? t.addPrice : 0);
      }, 0);

      const unitPrice = product.price + sizeObj.addPrice + toppingsCost;
      const signature = buildVariantSignature(product.id, sizeObj.id, spiceObj.id, validToppingIds, notes);

      sanitizedCart.push({
        lineId: typeof entry.lineId === 'string' ? entry.lineId : `line_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        signature,
        productId: product.id,
        name: product.name,
        image: product.image,
        sizeId: sizeObj.id,
        sizeLabel: sizeObj.label,
        spiceId: spiceObj.id,
        spiceLabel: spiceObj.label,
        toppingIds: validToppingIds,
        toppingLabels: validToppingIds.map((tId) => optSet.toppings.find((t) => t.id === tId).label),
        notes: notes.trim(),
        unitPrice,
        quantity: qty
      });
    }
    state.cart = sanitizedCart;
  }

  function loadStateFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);

      if (Array.isArray(parsed.cart)) {
        state.cart = parsed.cart;
        revalidateStoredCartAgainstMenu();
      }

      if (parsed.promoCode) {
        if (parsed.promoMeta && parsed.promoMeta.code === parsed.promoCode) {
          state.promoCode = parsed.promoCode;
          state.promoMeta = parsed.promoMeta;
          state.promoFeedback = {
            type: 'success',
            message: `${parsed.promoCode} applied (${parsed.promoMeta.label})`
          };
        } else if (PROMO_CODES[parsed.promoCode]) {
          state.promoCode = parsed.promoCode;
          state.promoMeta = PROMO_CODES[parsed.promoCode];
          state.promoFeedback = {
            type: 'success',
            message: `${parsed.promoCode} applied (${PROMO_CODES[parsed.promoCode].label})`
          };
        }
      }
    } catch (err) {
      state.cart = [];
      state.promoCode = null;
      state.promoMeta = null;
    }
  }

  /* ---------- 8. ICONS & TOAST ---------- */
  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  let toastTimer = null;
  function showToast(message, variant = 'success') {
    els.toastMessage.textContent = message;
    if (variant === 'error') {
      els.toastIconBox.className = 'w-7 h-7 bg-chili text-cream flex items-center justify-center shrink-0';
      els.toastIconBox.innerHTML = '<i data-lucide="alert-circle" class="w-4 h-4 stroke-[2.5]"></i>';
    } else {
      els.toastIconBox.className = 'w-7 h-7 bg-mustard text-ink flex items-center justify-center shrink-0';
      els.toastIconBox.innerHTML = '<i data-lucide="check" class="w-4 h-4 stroke-[3]"></i>';
    }
    refreshIcons();

    els.toastEl.classList.remove('translate-y-24', 'opacity-0');
    els.toastEl.classList.add('translate-y-0', 'opacity-100');

    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toastEl.classList.remove('translate-y-0', 'opacity-100');
      els.toastEl.classList.add('translate-y-24', 'opacity-0');
    }, 2800);
  }

  function triggerCartBadgePulse() {
    if (!els.cartBadgeCount || prefersReducedMotion()) return;
    els.cartBadgeCount.classList.remove('animate-badge-pulse');
    void els.cartBadgeCount.offsetWidth;
    els.cartBadgeCount.classList.add('animate-badge-pulse');
  }

  function flashQuickAddButton(btnEl) {
    if (!btnEl) return;
    const origHTML = btnEl.dataset.origHtml || btnEl.innerHTML;
    btnEl.dataset.origHtml = origHTML;
    btnEl.classList.add('is-added');
    btnEl.innerHTML = '<i data-lucide="check" class="w-3.5 h-3.5 stroke-[3]"></i><span>Added!</span>';
    refreshIcons();

    setTimeout(() => {
      if (btnEl && btnEl.isConnected) {
        btnEl.classList.remove('is-added');
        btnEl.innerHTML = origHTML;
        refreshIcons();
      }
    }, 900);
  }

  /* ---------- 9. RENDER FUNCTIONS (PURELY FROM STATE) ---------- */
  function getBadgeClasses(badge) {
    if (badge === 'Spicy') return 'bg-chili text-cream';
    if (badge === 'New') return 'bg-ink text-mustard';
    if (badge === 'Loaded') return 'bg-cream text-ink';
    return 'bg-mustard text-ink';
  }

  function renderStandardProductCard(item) {
    const badgeClass = getBadgeClasses(item.badge);
    return `
      <article
        data-reveal
        data-action="open-modal"
        data-product-id="${item.id}"
        tabindex="0"
        role="button"
        aria-label="Customize ${escapeHTML(item.name)}"
        class="reveal-on-scroll tactile-card bg-white p-4 flex flex-col justify-between cursor-pointer group focus:outline-none focus:ring-2 focus:ring-chili"
      >
        <div>
          <div class="relative aspect-[4/3] border-2 border-ink overflow-hidden bg-cream-deep mb-4">
            <img
              src="${item.image}"
              alt="${escapeHTML(item.name)}"
              class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
            ${item.badge ? `
              <span class="absolute top-2.5 left-2.5 ${badgeClass} border-2 border-ink shadow-hard-xs px-2 py-0.5 font-mono text-[10px] font-bold uppercase">
                ${escapeHTML(item.badge)}
              </span>
            ` : ''}
            ${item.isSpicy ? `
              <span class="absolute top-2.5 right-2.5 bg-chili text-cream border-2 border-ink w-7 h-7 flex items-center justify-center shadow-hard-xs" title="Spicy">
                <i data-lucide="flame" class="w-3.5 h-3.5"></i>
              </span>
            ` : ''}
          </div>

          <div class="flex items-center justify-between gap-2 mb-1">
            <span class="font-mono text-[11px] font-bold uppercase text-chili">${escapeHTML(item.categoryLabel)}</span>
            <span class="font-mono text-[11px] font-bold text-ink/60">${item.popularity}%</span>
          </div>

          <h3 class="font-heading text-lg font-bold uppercase leading-snug group-hover:text-chili transition-colors">
            ${escapeHTML(item.name)}
          </h3>

          <p class="text-xs text-ink/75 mt-1.5 line-clamp-2 leading-relaxed">
            ${escapeHTML(item.description)}
          </p>
        </div>

        <div class="pt-4 mt-4 border-t-2 border-ink/15 flex items-center justify-between gap-2">
          <div class="min-w-0">
            <span class="font-mono text-[10px] font-bold uppercase text-ink/60 block">From</span>
            <span class="font-mono text-base font-bold text-ink">${formatRupiah(item.price)}</span>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-action="quick-add"
              data-product-id="${item.id}"
              class="quick-add-btn tactile-btn bg-mustard text-ink min-h-[44px] px-3.5 py-2 font-heading font-bold text-xs uppercase tracking-wider inline-flex items-center gap-1"
              aria-label="Quick add ${escapeHTML(item.name)}"
            >
              <i data-lucide="plus" class="w-3.5 h-3.5 stroke-[2.5]"></i>
              <span>Quick Add</span>
            </button>
            <button
              type="button"
              data-action="open-modal"
              data-product-id="${item.id}"
              class="tactile-btn bg-white hover:bg-chili hover:text-cream text-ink w-11 h-11 flex items-center justify-center"
              aria-label="Customize ${escapeHTML(item.name)}"
              title="Customize size, spice &amp; toppings"
            >
              <i data-lucide="sliders-horizontal" class="w-4 h-4"></i>
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function renderHomeFeatured() {
    const topThree = [...state.menu]
      .filter((item) => item.category !== 'combo')
      .sort((a, b) => b.popularity - a.popularity || a.id - b.id)
      .slice(0, 3);

    els.homeFeaturedGrid.innerHTML = topThree.map((item) => renderStandardProductCard(item)).join('');
    if (state.route === 'home') {
      observeRevealElements(els.pageHome);
    }
    refreshIcons();
  }

  function renderFilterBar() {
    if (els.searchInput.value !== state.filters.search) {
      els.searchInput.value = state.filters.search;
    }
    if (state.filters.search.trim().length > 0) {
      els.clearSearchBtn.classList.remove('hidden');
      els.clearSearchBtn.classList.add('flex');
    } else {
      els.clearSearchBtn.classList.add('hidden');
      els.clearSearchBtn.classList.remove('flex');
    }

    if (els.sortSelect.value !== state.filters.sort) {
      els.sortSelect.value = state.filters.sort;
    }

    // Category tabs
    els.categoryTabs.innerHTML = CATEGORIES.map((cat) => {
      const isActive = cat.id === state.filters.category;
      const count = cat.id === 'all'
        ? state.menu.length
        : state.menu.filter((m) => m.category === cat.id).length;
      return `
        <button
          type="button"
          data-category="${cat.id}"
          role="tab"
          aria-selected="${String(isActive)}"
          class="tactile-btn ${isActive ? 'bg-ink text-cream' : 'bg-white text-ink'} min-h-[44px] px-4 py-2 font-heading font-bold text-xs sm:text-sm uppercase whitespace-nowrap shrink-0 inline-flex items-center gap-2"
        >
          <span>${escapeHTML(cat.label)}</span>
          <span class="font-mono text-[10px] px-1.5 py-0.5 ${isActive ? 'bg-mustard text-ink' : 'bg-cream-deep text-ink'} border border-ink">${count}</span>
        </button>
      `;
    }).join('');

    // Quick-Filter Tag Chips
    els.quickFilterChips.innerHTML = QUICK_FILTER_CHIPS.map((chip) => {
      const active = state.filters.tags.includes(chip.id);
      return `
        <button
          type="button"
          data-tag-chip="${chip.id}"
          aria-pressed="${String(active)}"
          class="tactile-btn ${active ? 'bg-chili text-cream' : 'bg-cream text-ink'} min-h-[44px] px-3.5 py-2 font-mono font-bold text-[11px] uppercase whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
        >
          <i data-lucide="${chip.icon}" class="w-3.5 h-3.5"></i>
          <span>${escapeHTML(chip.label)}</span>
        </button>
      `;
    }).join('');
  }

  function renderMenuGrid() {
    const items = getFilteredMenu();
    els.resultsCount.textContent = `${items.length} ${items.length === 1 ? 'Item' : 'Items'}`;

    if (items.length === 0) {
      els.menuGrid.className = 'grid grid-cols-1';
      els.menuGrid.innerHTML = `
        <div class="bg-white border-2 border-ink shadow-hard p-10 text-center max-w-lg mx-auto w-full animate-card-pop">
          <div class="w-14 h-14 bg-mustard border-2 border-ink shadow-hard-xs mx-auto flex items-center justify-center mb-4">
            <i data-lucide="search-x" class="w-7 h-7 stroke-[2.5]"></i>
          </div>
          <h3 class="font-display text-2xl font-extrabold uppercase">No Cravings Matched</h3>
          <p class="text-sm text-ink/75 mt-2">
            Nothing matched your current search or filter chips. Reset filters to view all ${state.menu.length} items.
          </p>
          <button
            type="button"
            data-action="reset-filters"
            class="tactile-btn mt-6 bg-chili text-cream min-h-[44px] px-6 py-3 font-heading font-bold text-xs uppercase tracking-wider inline-flex items-center gap-2"
          >
            <i data-lucide="rotate-ccw" class="w-4 h-4"></i>
            <span>Reset Filters</span>
          </button>
        </div>
      `;
      refreshIcons();
      return;
    }

    if (items.length === 1) {
      els.menuGrid.className = 'grid grid-cols-1 max-w-md mx-auto gap-6';
    } else if (items.length === 2) {
      els.menuGrid.className = 'grid grid-cols-1 md:grid-cols-2 gap-6';
    } else {
      els.menuGrid.className = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6';
    }

    const useSpotlightFirst = items.length >= 5 && items.length % 3 === 2;

    els.menuGrid.innerHTML = items
      .map((item, idx) => {
        const isSpotlight = useSpotlightFirst && idx === 0;
        if (isSpotlight) {
          const badgeClass = getBadgeClasses(item.badge);
          return `
            <article
              data-reveal
              data-action="open-modal"
              data-product-id="${item.id}"
              tabindex="0"
              role="button"
              aria-label="Customize ${escapeHTML(item.name)}"
              class="reveal-on-scroll lg:col-span-2 tactile-card bg-white p-4 flex flex-col sm:flex-row gap-5 cursor-pointer group focus:outline-none focus:ring-2 focus:ring-chili"
            >
              <div class="relative w-full sm:w-1/2 aspect-[4/3] sm:aspect-auto sm:min-h-[240px] border-2 border-ink overflow-hidden bg-cream-deep shrink-0">
                <img
                  src="${item.image}"
                  alt="${escapeHTML(item.name)}"
                  class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                />
                ${item.badge ? `
                  <span class="absolute top-3 left-3 ${badgeClass} border-2 border-ink shadow-hard-xs px-2.5 py-1 font-mono text-[11px] font-bold uppercase">
                    ${escapeHTML(item.badge)}
                  </span>
                ` : ''}
              </div>
              <div class="flex-1 flex flex-col justify-between py-1">
                <div>
                  <div class="flex items-center justify-between gap-2 mb-2">
                    <span class="font-mono text-[11px] font-bold uppercase text-chili">${escapeHTML(item.categoryLabel)}</span>
                    <span class="font-mono text-[11px] font-bold flex items-center gap-1 text-ink/70">
                      <i data-lucide="flame" class="w-3.5 h-3.5 text-chili"></i> ${item.popularity}% Loved
                    </span>
                  </div>
                  <h3 class="font-display text-2xl font-extrabold uppercase leading-tight group-hover:text-chili transition-colors">
                    ${escapeHTML(item.name)}
                  </h3>
                  <p class="text-sm text-ink/75 mt-2.5 leading-relaxed">
                    ${escapeHTML(item.description)}
                  </p>
                </div>
                <div class="pt-5 mt-5 border-t-2 border-ink/15 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span class="font-mono text-[10px] font-bold uppercase text-ink/60 block">Starts at</span>
                    <span class="font-mono text-xl font-bold text-ink">${formatRupiah(item.price)}</span>
                  </div>
                  <div class="flex items-center gap-2">
                    <button
                      type="button"
                      data-action="quick-add"
                      data-product-id="${item.id}"
                      class="quick-add-btn tactile-btn bg-mustard text-ink min-h-[44px] px-4 py-2.5 font-heading font-bold text-xs uppercase tracking-wider inline-flex items-center gap-1.5"
                    >
                      <i data-lucide="plus" class="w-3.5 h-3.5 stroke-[2.5]"></i>
                      <span>Quick Add</span>
                    </button>
                    <button
                      type="button"
                      data-action="open-modal"
                      data-product-id="${item.id}"
                      class="tactile-btn bg-chili text-cream min-h-[44px] px-4 py-2.5 font-heading font-bold text-xs uppercase tracking-wider inline-flex items-center gap-1.5"
                    >
                      <i data-lucide="sliders-horizontal" class="w-3.5 h-3.5"></i>
                      <span>Customize</span>
                    </button>
                  </div>
                </div>
              </div>
            </article>
          `;
        }

        return renderStandardProductCard(item);
      })
      .join('');

    if (state.route === 'menu') {
      observeRevealElements(els.pageMenu, { resetBelowFold: true });
    }
    refreshIcons();
  }

  function renderCombosGrid() {
    const combos = state.menu.filter((item) => item.category === 'combo');
    els.combosGrid.innerHTML = combos
      .map((combo, idx) => {
        const isPopular = idx === 1;
        const perks = Array.isArray(combo.perks) ? combo.perks : [];
        return `
          <article
            data-reveal
            data-action="open-modal"
            data-product-id="${combo.id}"
            tabindex="0"
            role="button"
            aria-label="Customize ${escapeHTML(combo.name)}"
            class="reveal-on-scroll tactile-card ${isPopular ? 'bg-ink text-cream' : 'bg-white text-ink'} p-5 flex flex-col justify-between cursor-pointer group focus:outline-none focus:ring-2 focus:ring-chili"
          >
            <div>
              <div class="relative aspect-[16/10] border-2 ${isPopular ? 'border-cream' : 'border-ink'} overflow-hidden bg-cream-deep mb-4">
                <img src="${combo.image}" alt="${escapeHTML(combo.name)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
                <span class="absolute top-2.5 left-2.5 font-mono text-[11px] font-bold uppercase px-2.5 py-1 border-2 ${isPopular ? 'bg-mustard text-ink border-ink' : 'bg-chili text-cream border-ink'} shadow-hard-xs">
                  ${escapeHTML(combo.savingsBadge || combo.badge || 'COMBO')}
                </span>
              </div>

              <div class="flex items-center justify-between gap-2 mb-1">
                <span class="font-mono text-[11px] font-bold uppercase ${isPopular ? 'text-mustard' : 'text-chili'}">Bundle Crate</span>
                ${combo.originalPrice ? `
                  <span class="font-mono text-xs line-through ${isPopular ? 'text-cream/55' : 'text-ink/50'}">
                    ${formatRupiah(combo.originalPrice)}
                  </span>
                ` : ''}
              </div>

              <h3 class="font-display text-2xl font-extrabold uppercase leading-tight">
                ${escapeHTML(combo.name)}
              </h3>
              <p class="text-xs ${isPopular ? 'text-cream/80' : 'text-ink/75'} mt-2 leading-relaxed">
                ${escapeHTML(combo.description)}
              </p>

              <ul class="mt-4 space-y-2 text-xs font-medium">
                ${perks
                  .map(
                    (perk) => `
                      <li class="flex items-center gap-2">
                        <i data-lucide="check" class="w-4 h-4 ${isPopular ? 'text-mustard' : 'text-mint'} shrink-0 stroke-[2.5]"></i>
                        <span>${escapeHTML(perk)}</span>
                      </li>
                    `
                  )
                  .join('')}
              </ul>
            </div>

            <div class="pt-5 mt-5 border-t-2 ${isPopular ? 'border-cream/20' : 'border-ink/15'} flex items-center justify-between gap-2">
              <div>
                <span class="font-mono text-[10px] font-bold uppercase ${isPopular ? 'text-cream/60' : 'text-ink/60'} block">Box Price</span>
                <span class="font-mono text-xl font-bold ${isPopular ? 'text-mustard' : 'text-chili'}">${formatRupiah(combo.price)}</span>
              </div>
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  data-action="quick-add"
                  data-product-id="${combo.id}"
                  class="quick-add-btn tactile-btn ${isPopular ? 'bg-white text-ink' : 'bg-cream text-ink'} min-h-[44px] px-3 py-2 font-heading font-bold text-xs uppercase tracking-wider inline-flex items-center gap-1"
                  aria-label="Quick add ${escapeHTML(combo.name)}"
                >
                  <i data-lucide="plus" class="w-3.5 h-3.5 stroke-[2.5]"></i>
                  <span>Quick Add</span>
                </button>
                <button
                  type="button"
                  data-action="open-modal"
                  data-product-id="${combo.id}"
                  class="tactile-btn ${isPopular ? 'bg-mustard text-ink' : 'bg-chili text-cream'} min-h-[44px] px-3.5 py-2 font-heading font-bold text-xs uppercase tracking-wider inline-flex items-center gap-1"
                >
                  <i data-lucide="sliders-horizontal" class="w-3.5 h-3.5"></i>
                  <span>Build</span>
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
    if (state.route === 'deals') {
      observeRevealElements(els.pageDeals, { resetBelowFold: true });
    }
    refreshIcons();
  }

  function renderModal() {
    if (!state.modal.isOpen) {
      els.customizeModal.classList.add('hidden');
      els.customizeModal.classList.remove('flex');
      syncBodyScroll();
      return;
    }

    const product = findProductById(state.modal.productId);
    if (!product) {
      state.modal.isOpen = false;
      els.customizeModal.classList.add('hidden');
      els.customizeModal.classList.remove('flex');
      syncBodyScroll();
      return;
    }

    const optSet = getOptionSetForProduct(product);

    const wasHidden = els.customizeModal.classList.contains('hidden');
    els.customizeModal.classList.remove('hidden');
    els.customizeModal.classList.add('flex');
    if (wasHidden && els.customizeModalCard && !prefersReducedMotion()) {
      els.customizeModalCard.classList.add('is-sheet-entering');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          els.customizeModalCard.classList.remove('is-sheet-entering');
        });
      });
    }
    els.modalCategoryBadge.textContent = product.categoryLabel.toUpperCase();
    els.modalProductImage.src = product.image;
    els.modalProductImage.alt = product.name;
    els.modalProductTitle.textContent = product.name;
    els.modalProductDesc.textContent = product.description;
    els.modalBasePrice.textContent = formatRupiah(product.price);
    els.modalSizeHeading.textContent = optSet.sizeTitle;
    els.modalSpiceHeading.textContent = optSet.spiceTitle;
    els.modalToppingsHeading.textContent = optSet.toppingsTitle;

    els.modalSizesContainer.innerHTML = optSet.sizes
      .map((sz) => {
        const active = state.modal.sizeId === sz.id;
        return `
          <button
            type="button"
            data-action="select-size"
            data-size-id="${sz.id}"
            class="min-h-[44px] p-2.5 border-2 border-ink text-left transition-all ${active ? 'bg-mustard shadow-hard-xs' : 'bg-white hover:bg-cream-deep'}"
          >
            <div class="flex items-center justify-between gap-1">
              <span class="font-heading text-xs font-bold uppercase">${escapeHTML(sz.label)}</span>
              ${active ? '<i data-lucide="check" class="w-3.5 h-3.5 stroke-[3]"></i>' : ''}
            </div>
            <div class="flex items-center justify-between mt-1 font-mono text-[10px]">
              <span class="text-ink/70">${escapeHTML(sz.meta)}</span>
              <span class="font-bold">${sz.addPrice > 0 ? '+' + formatRupiah(sz.addPrice) : 'Free'}</span>
            </div>
          </button>
        `;
      })
      .join('');

    els.modalSpicesContainer.innerHTML = optSet.spices
      .map((sp) => {
        const active = state.modal.spiceId === sp.id;
        return `
          <button
            type="button"
            data-action="select-spice"
            data-spice-id="${sp.id}"
            class="min-h-[48px] p-2.5 border-2 border-ink flex flex-col items-center justify-center gap-1 transition-all ${active ? 'bg-chili text-cream shadow-hard-xs' : 'bg-white text-ink hover:bg-cream-deep'}"
          >
            <i data-lucide="${sp.heat === 0 ? 'smile' : sp.heat === 1 ? 'flame' : 'zap'}" class="w-4 h-4"></i>
            <span class="font-heading text-[11px] font-bold uppercase text-center leading-tight">${escapeHTML(sp.label)}</span>
          </button>
        `;
      })
      .join('');

    els.modalToppingsContainer.innerHTML = optSet.toppings
      .map((top) => {
        const checked = state.modal.toppingIds.includes(top.id);
        return `
          <button
            type="button"
            data-action="toggle-topping"
            data-topping-id="${top.id}"
            aria-pressed="${String(checked)}"
            class="min-h-[44px] p-2.5 border-2 border-ink flex items-center justify-between gap-2 text-left transition-all ${checked ? 'bg-ink text-cream shadow-hard-xs' : 'bg-white text-ink hover:bg-cream-deep'}"
          >
            <span class="flex items-center gap-2 min-w-0">
              <span class="w-4 h-4 border-2 ${checked ? 'border-mustard bg-mustard text-ink' : 'border-ink bg-cream'} flex items-center justify-center shrink-0">
                ${checked ? '<i data-lucide="check" class="w-3 h-3 stroke-[3]"></i>' : ''}
              </span>
              <span class="font-heading text-xs font-bold truncate">${escapeHTML(top.label)}</span>
            </span>
            <span class="font-mono text-[11px] font-bold shrink-0 ${checked ? 'text-mustard' : 'text-chili'}">
              +${formatRupiah(top.addPrice)}
            </span>
          </button>
        `;
      })
      .join('');

    if (els.modalNotesInput.value !== state.modal.notes) {
      els.modalNotesInput.value = state.modal.notes;
    }
    els.modalNotesCount.textContent = `${state.modal.notes.length}/${MAX_NOTES_LENGTH}`;

    const qty = sanitizeQty(state.modal.quantity);
    els.modalQtyValue.textContent = String(qty);
    els.modalQtyMinusBtn.disabled = qty <= 1;

    const { unitPrice, totalPrice } = calculateModalPricing();
    els.modalUnitPrice.textContent = formatRupiah(unitPrice);
    els.modalTotalPrice.textContent = formatRupiah(totalPrice);
    els.modalSubmitBtnPrice.textContent = formatRupiah(totalPrice);

    syncBodyScroll();
    refreshIcons();
  }

  function renderCart() {
    const summary = calculateCartSummary();

    els.cartBadgeCount.textContent = String(summary.totalItems);
    els.cartHeaderCount.textContent = `${summary.totalItems} ${summary.totalItems === 1 ? 'item' : 'items'} in bag`;

    if (state.ui.isCartOpen) {
      els.cartDrawer.classList.remove('hidden');
      requestAnimationFrame(() => {
        els.cartBackdrop.classList.remove('opacity-0');
        els.cartBackdrop.classList.add('opacity-100');
        els.cartPanel.classList.remove('translate-x-full');
        els.cartPanel.classList.add('translate-x-0');
      });
    } else {
      els.cartBackdrop.classList.remove('opacity-100');
      els.cartBackdrop.classList.add('opacity-0');
      els.cartPanel.classList.remove('translate-x-0');
      els.cartPanel.classList.add('translate-x-full');
      setTimeout(() => {
        if (!state.ui.isCartOpen) {
          els.cartDrawer.classList.add('hidden');
        }
      }, 260);
    }

    if (state.cart.length === 0) {
      els.clearCartBtn.classList.add('hidden');
      els.checkoutBtn.disabled = true;
      els.cartUpsellContainer.classList.add('hidden');
      els.cartUpsellContainer.innerHTML = '';
      els.cartItemsContainer.innerHTML = `
        <div class="h-full min-h-[240px] flex flex-col items-center justify-center text-center p-6">
          <div class="w-16 h-16 bg-mustard border-2 border-ink shadow-hard-sm flex items-center justify-center mb-4">
            <i data-lucide="shopping-bag" class="w-8 h-8 stroke-[2]"></i>
          </div>
          <h3 class="font-display text-xl font-extrabold uppercase">Your Bag Is Empty</h3>
          <p class="text-xs text-ink/70 mt-1.5 max-w-xs">
            Build a smashed burger, grab crispy wings, or drop in a combo box to get grilling.
          </p>
          <button
            type="button"
            data-action="close-cart-to-menu"
            class="tactile-btn mt-5 bg-chili text-cream min-h-[44px] px-5 py-2.5 font-heading font-bold text-xs uppercase tracking-wider"
          >
            Browse Menu
          </button>
        </div>
      `;
    } else {
      els.clearCartBtn.classList.remove('hidden');
      els.checkoutBtn.disabled = false;
      els.cartItemsContainer.innerHTML = state.cart
        .map((item) => {
          const qty = sanitizeQty(item.quantity);
          const lineTotal = item.unitPrice * qty;
          const toppingsSummary = item.toppingLabels.length > 0 ? item.toppingLabels.join(', ') : 'No extras';
          return `
            <div class="bg-white border-2 border-ink shadow-hard-xs p-3 flex gap-3">
              <div class="w-16 h-16 border-2 border-ink overflow-hidden bg-cream-deep shrink-0">
                <img src="${item.image}" alt="${escapeHTML(item.name)}" class="w-full h-full object-cover" />
              </div>
              <div class="flex-1 min-w-0">
                <div class="flex items-start justify-between gap-1">
                  <h4 class="font-heading text-xs sm:text-sm font-bold uppercase leading-tight truncate pt-1">${escapeHTML(item.name)}</h4>
                  <button
                    type="button"
                    data-action="remove-cart-item"
                    data-line-id="${item.lineId}"
                    class="text-ink/60 hover:text-chili w-11 h-11 -mr-2 -mt-2 flex items-center justify-center shrink-0"
                    aria-label="Remove ${escapeHTML(item.name)}"
                  >
                    <i data-lucide="trash-2" class="w-4 h-4"></i>
                  </button>
                </div>

                <p class="font-mono text-[10px] font-bold text-ink/70 mt-0.5">
                  ${escapeHTML(item.sizeLabel)} • ${escapeHTML(item.spiceLabel)}
                </p>
                <p class="text-[11px] text-ink/65 truncate">+ ${escapeHTML(toppingsSummary)}</p>
                ${item.notes ? `<p class="font-mono text-[10px] bg-cream border border-ink/20 px-1.5 py-0.5 mt-1 truncate">Note: "${escapeHTML(item.notes)}"</p>` : ''}

                <div class="flex items-center justify-between gap-2 mt-2.5 pt-2 border-t border-ink/15">
                  <span class="font-mono text-xs sm:text-sm font-bold text-chili">${formatRupiah(lineTotal)}</span>
                  <div class="flex items-center border-2 border-ink bg-cream shrink-0">
                    <button
                      type="button"
                      data-action="cart-qty-minus"
                      data-line-id="${item.lineId}"
                      ${qty <= 1 ? 'disabled' : ''}
                      class="w-11 h-11 flex items-center justify-center hover:bg-mustard disabled:opacity-35 disabled:cursor-not-allowed border-r border-ink"
                      aria-label="Decrease quantity"
                    >
                      <i data-lucide="minus" class="w-3.5 h-3.5 stroke-[2.5]"></i>
                    </button>
                    <span class="w-8 text-center font-mono text-xs font-bold">${qty}</span>
                    <button
                      type="button"
                      data-action="cart-qty-plus"
                      data-line-id="${item.lineId}"
                      class="w-11 h-11 flex items-center justify-center hover:bg-mustard border-l border-ink"
                      aria-label="Increase quantity"
                    >
                      <i data-lucide="plus" class="w-3.5 h-3.5 stroke-[2.5]"></i>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          `;
        })
        .join('');

      // Smart Cart Upsell: "Complete Your Meal"
      const upsell = getCartUpsellItem();
      if (upsell) {
        els.cartUpsellContainer.classList.remove('hidden');
        els.cartUpsellContainer.innerHTML = `
          <div class="bg-mustard/25 border-2 border-ink p-3 shadow-hard-xs space-y-2">
            <div class="flex items-center justify-between font-mono text-[10px] font-bold uppercase">
              <span class="text-chili flex items-center gap-1"><i data-lucide="sparkles" class="w-3.5 h-3.5"></i> Complete Your Meal</span>
              <span class="text-ink/70">${escapeHTML(upsell.reason)}</span>
            </div>
            <div class="flex items-center gap-3">
              <div class="w-11 h-11 border-2 border-ink overflow-hidden bg-white shrink-0">
                <img src="${upsell.item.image}" alt="${escapeHTML(upsell.item.name)}" class="w-full h-full object-cover" />
              </div>
              <div class="flex-1 min-w-0">
                <p class="font-heading text-xs font-bold uppercase truncate">${escapeHTML(upsell.item.name)}</p>
                <p class="font-mono text-[11px] font-bold text-chili">${formatRupiah(upsell.item.price)}</p>
              </div>
              <button
                type="button"
                data-action="quick-add-upsell"
                data-product-id="${upsell.item.id}"
                class="tactile-btn bg-mustard text-ink min-h-[44px] px-3.5 py-2 font-heading font-bold text-[11px] uppercase shrink-0 inline-flex items-center gap-1"
              >
                <i data-lucide="plus" class="w-3 h-3 stroke-[2.5]"></i>
                <span>Add</span>
              </button>
            </div>
          </div>
        `;
      } else {
        els.cartUpsellContainer.classList.add('hidden');
        els.cartUpsellContainer.innerHTML = '';
      }
    }

    if (state.promoCode && getActivePromoObj()) {
      els.promoCodeInput.value = state.promoCode;
    }
    if (state.promoFeedback.message) {
      els.promoFeedbackBox.classList.remove('hidden');
      els.promoFeedbackBox.classList.add('flex');
      els.promoFeedbackText.textContent = state.promoFeedback.message;
      if (state.promoFeedback.type === 'success') {
        els.promoFeedbackBox.className = 'mt-2 text-xs font-mono font-bold flex items-center justify-between gap-2 px-2.5 py-1.5 border-2 border-ink bg-mint/15 text-mint';
        els.removePromoBtn.classList.remove('hidden');
      } else {
        els.promoFeedbackBox.className = 'mt-2 text-xs font-mono font-bold flex items-center justify-between gap-2 px-2.5 py-1.5 border-2 border-ink bg-chili/10 text-chili';
        els.removePromoBtn.classList.add('hidden');
      }
    } else {
      els.promoFeedbackBox.classList.add('hidden');
      els.promoFeedbackBox.classList.remove('flex');
    }

    els.summarySubtotal.textContent = formatRupiah(summary.subtotal);
    if (summary.promoObj && summary.discount > 0) {
      els.summaryDiscountRow.classList.remove('hidden');
      els.summaryDiscountRow.classList.add('flex');
      els.summaryDiscountLabel.textContent = `Promo (${summary.promoObj.code} • ${summary.promoObj.label})`;
      els.summaryDiscount.textContent = `-${formatRupiah(summary.discount)}`;
    } else {
      els.summaryDiscountRow.classList.add('hidden');
      els.summaryDiscountRow.classList.remove('flex');
    }
    els.summaryTax.textContent = formatRupiah(summary.tax);
    els.summaryDelivery.textContent = summary.isFreeDelivery
      ? 'FREE'
      : formatRupiah(summary.delivery);
    els.summaryGrandTotal.textContent = formatRupiah(summary.grandTotal);

    syncBodyScroll();
    refreshIcons();
  }

  function renderReceipt() {
    if (!state.ui.isReceiptOpen || !state.receipt) {
      els.receiptModal.classList.add('hidden');
      els.receiptModal.classList.remove('flex');
      syncBodyScroll();
      return;
    }

    const r = state.receipt;
    const stageIdx = Math.min(ORDER_TRACKER_STAGES.length - 1, Math.max(0, r.stageIndex || 0));
    const progressPct = Math.round(((stageIdx + 1) / ORDER_TRACKER_STAGES.length) * 100);
    const isFinalStage = stageIdx >= ORDER_TRACKER_STAGES.length - 1;

    const wasHidden = els.receiptModal.classList.contains('hidden');
    els.receiptModal.classList.remove('hidden');
    els.receiptModal.classList.add('flex');
    if (wasHidden && els.receiptModalCard && !prefersReducedMotion()) {
      els.receiptModalCard.classList.add('is-sheet-entering');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          els.receiptModalCard.classList.remove('is-sheet-entering');
        });
      });
    }
    els.receiptBody.innerHTML = `
      <!-- Live Interactive Order Status Tracker -->
      <div class="bg-white border-2 border-ink p-4 space-y-3 shadow-hard-xs">
        <div class="flex items-center justify-between gap-2">
          <div>
            <span class="font-mono text-[10px] font-bold uppercase text-chili">Live Kitchen Tracker</span>
            <h3 class="font-heading text-sm font-bold uppercase">${escapeHTML(ORDER_TRACKER_STAGES[stageIdx].title)}</h3>
          </div>
          <span class="font-mono text-xs font-bold bg-mustard border border-ink px-2 py-0.5">${progressPct}%</span>
        </div>

        <!-- Progress Bar -->
        <div class="w-full h-2.5 bg-cream-deep border-2 border-ink overflow-hidden">
          <div class="h-full bg-mint transition-all duration-500" style="width: ${progressPct}%"></div>
        </div>

        <!-- 4 Stages -->
        <div class="space-y-2 pt-1">
          ${ORDER_TRACKER_STAGES.map((stage, idx) => {
            const done = idx < stageIdx;
            const active = idx === stageIdx;
            return `
              <div class="flex items-center gap-2.5 p-2 border ${active ? 'border-ink bg-mustard/25 font-bold' : done ? 'border-mint/40 bg-mint/10 text-mint' : 'border-ink/15 text-ink/45'}">
                <div class="w-6 h-6 border border-ink flex items-center justify-center shrink-0 ${active ? 'bg-chili text-cream tracker-active-dot' : done ? 'bg-mint text-cream' : 'bg-cream'}">
                  <i data-lucide="${done ? 'check' : stage.icon}" class="w-3.5 h-3.5"></i>
                </div>
                <div class="min-w-0 flex-1">
                  <p class="font-heading text-[11px] uppercase leading-tight">${escapeHTML(stage.title)}</p>
                  <p class="font-mono text-[10px] opacity-80 truncate">${escapeHTML(stage.detail)}</p>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        ${!isFinalStage ? `
          <button
            type="button"
            data-action="advance-order-stage"
            class="tactile-btn w-full bg-cream hover:bg-mustard text-ink min-h-[44px] py-2 px-3 font-mono text-[11px] font-bold uppercase flex items-center justify-center gap-1.5"
          >
            <i data-lucide="fast-forward" class="w-3.5 h-3.5"></i>
            <span>Simulate Next Stage</span>
          </button>
        ` : `
          <div class="bg-mint text-cream border border-ink p-2 text-center font-mono text-[11px] font-bold uppercase">
            Order Ready — Enjoy Your CrunchBite Feast!
          </div>
        `}
      </div>

      <!-- Itemized Digital Receipt -->
      <div class="bg-white border-2 border-ink p-4 space-y-3 shadow-hard-xs">
        <div class="text-center border-b-2 border-dashed border-ink/30 pb-3">
          <p class="font-display text-lg font-extrabold uppercase">CRUNCHBITE KITCHEN</p>
          <p class="text-[11px] text-ink/70">Jl. Senopati No. 45 • Jakarta Selatan</p>
          <p class="text-[11px] font-bold text-chili mt-1">ORDER ${escapeHTML(r.orderNumber)}</p>
          <p class="text-[10px] text-ink/60">${escapeHTML(r.timestamp)}</p>
        </div>

        <div class="space-y-2.5 border-b-2 border-dashed border-ink/30 pb-3">
          ${r.items
            .map(
              (item) => `
                <div class="space-y-0.5">
                  <div class="flex justify-between gap-2 font-bold">
                    <span>${item.quantity}x ${escapeHTML(item.name)}</span>
                    <span class="shrink-0">${formatRupiah(item.unitPrice * item.quantity)}</span>
                  </div>
                  <p class="text-[10px] text-ink/65 pl-4">
                    ${escapeHTML(item.sizeLabel)} • ${escapeHTML(item.spiceLabel)}${item.toppingLabels.length ? ' • +' + escapeHTML(item.toppingLabels.join(', ')) : ''}
                  </p>
                  ${item.notes ? `<p class="text-[10px] text-ink/65 pl-4 italic">"${escapeHTML(item.notes)}"</p>` : ''}
                </div>
              `
            )
            .join('')}
        </div>

        <div class="space-y-1 text-[11px]">
          <div class="flex justify-between"><span class="text-ink/70">Subtotal</span><span>${formatRupiah(r.summary.subtotal)}</span></div>
          ${r.summary.discount > 0 ? `<div class="flex justify-between text-mint font-bold"><span>Promo (${escapeHTML(r.summary.promoObj.code)})</span><span>-${formatRupiah(r.summary.discount)}</span></div>` : ''}
          <div class="flex justify-between"><span class="text-ink/70">Tax (PB1 10%)</span><span>${formatRupiah(r.summary.tax)}</span></div>
          <div class="flex justify-between"><span class="text-ink/70">Delivery</span><span>${r.summary.isFreeDelivery ? 'FREE' : formatRupiah(r.summary.delivery)}</span></div>
          <div class="flex justify-between pt-2 mt-2 border-t-2 border-ink text-sm font-bold">
            <span>TOTAL PAID</span>
            <span class="text-chili">${formatRupiah(r.summary.grandTotal)}</span>
          </div>
        </div>
      </div>
    `;

    syncBodyScroll();
    refreshIcons();
  }

  /* ---------- 10. BACKEND API BRIDGE & STATE MUTATION ACTIONS ---------- */
  const STATUS_TO_STAGE_INDEX = {
    confirmed: 0,
    preparing: 1,
    packing: 2,
    completed: 3
  };
  const STAGE_INDEX_TO_STATUS = ['confirmed', 'preparing', 'packing', 'completed'];

  function canUseBackendAPI() {
    return (
      typeof window.fetch === 'function' &&
      (!window.location || window.location.protocol !== 'file:')
    );
  }

  async function loadMenusFromAPI() {
    if (!canUseBackendAPI()) return;
    try {
      const res = await window.fetch('api/get_menus.php', {
        headers: { Accept: 'application/json' }
      });
      if (!res.ok) return;
      const data = await res.json();
      if (!data || !data.success || !Array.isArray(data.items) || data.items.length === 0) {
        return;
      }
      state.menu = data.items;
      revalidateStoredCartAgainstMenu();
      saveStateToStorage();
      renderHomeFeatured();
      renderFilterBar();
      renderMenuGrid();
      renderCombosGrid();
      renderCart();
      const activePage = document.querySelector(`[data-page="${state.route}"]`);
      if (activePage) {
        observeRevealElements(activePage, { resetBelowFold: true });
      }
    } catch (err) {
      // Graceful fallback to embedded MENU_ITEMS when offline or unhosted
    }
  }

  function openProductModal(productId) {
    const product = findProductById(productId);
    if (!product) return;

    const optSet = getOptionSetForProduct(product);
    state.modal = {
      isOpen: true,
      productId: product.id,
      sizeId: optSet.sizes[0].id,
      spiceId: optSet.spices[0].id,
      toppingIds: [],
      notes: '',
      quantity: 1
    };
    renderModal();
  }

  function closeProductModal() {
    state.modal.isOpen = false;
    renderModal();
  }

  function upsertCartItem({ product, sizeObj, spiceObj, toppingIds, notes, quantity, unitPrice }) {
    const optSet = getOptionSetForProduct(product);
    const signature = buildVariantSignature(product.id, sizeObj.id, spiceObj.id, toppingIds, notes);
    const existingItem = state.cart.find((item) => item.signature === signature);

    if (existingItem) {
      existingItem.quantity = sanitizeQty(existingItem.quantity + quantity);
    } else {
      state.cart.push({
        lineId: `line_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        signature,
        productId: product.id,
        name: product.name,
        image: product.image,
        sizeId: sizeObj.id,
        sizeLabel: sizeObj.label,
        spiceId: spiceObj.id,
        spiceLabel: spiceObj.label,
        toppingIds,
        toppingLabels: toppingIds.map((tId) => optSet.toppings.find((t) => t.id === tId).label),
        notes,
        unitPrice,
        quantity
      });
    }
  }

  function addModalItemToCart() {
    const product = findProductById(state.modal.productId);
    if (!product) return;

    const optSet = getOptionSetForProduct(product);
    const sizeObj = optSet.sizes.find((s) => s.id === state.modal.sizeId) || optSet.sizes[0];
    const spiceObj = optSet.spices.find((s) => s.id === state.modal.spiceId) || optSet.spices[0];
    const toppingIds = [...state.modal.toppingIds];
    const notes = state.modal.notes.trim().slice(0, MAX_NOTES_LENGTH);
    const qtyToAdd = sanitizeQty(state.modal.quantity);
    const { unitPrice } = calculateModalPricing();

    upsertCartItem({ product, sizeObj, spiceObj, toppingIds, notes, quantity: qtyToAdd, unitPrice });
    saveStateToStorage();
    closeProductModal();
    renderCart();
    triggerCartBadgePulse();
    showToast(`Added ${qtyToAdd}x ${product.name} to bag`);
  }

  function quickAddProductToCart(productId, triggerBtn = null) {
    const product = findProductById(productId);
    if (!product) return;

    const optSet = getOptionSetForProduct(product);
    upsertCartItem({
      product,
      sizeObj: optSet.sizes[0],
      spiceObj: optSet.spices[0],
      toppingIds: [],
      notes: '',
      quantity: 1,
      unitPrice: product.price
    });
    saveStateToStorage();
    renderCart();
    triggerCartBadgePulse();
    flashQuickAddButton(triggerBtn);
    showToast(`Added ${product.name} to bag`);
  }

  function applyLocalPromoFallback(code) {
    const promo = PROMO_CODES[code];
    if (!promo) {
      state.promoCode = null;
      state.promoMeta = null;
      state.promoFeedback = { type: 'error', message: `"${code}" is not valid. Try CRUNCH15.` };
      saveStateToStorage();
      renderCart();
      showToast('Invalid promo code', 'error');
      return;
    }

    state.promoCode = promo.code;
    state.promoMeta = promo;
    state.promoFeedback = { type: 'success', message: `${promo.code} applied (${promo.label})` };
    saveStateToStorage();
    renderCart();
    showToast(`${promo.code} applied — ${promo.label}!`);
  }

  async function applyPromoCode(rawCode) {
    const code = String(rawCode || '').trim().toUpperCase();
    if (!code) {
      state.promoCode = null;
      state.promoMeta = null;
      state.promoFeedback = { type: 'error', message: 'Enter a promo code first (try CRUNCH15).' };
      saveStateToStorage();
      renderCart();
      return;
    }

    if (!canUseBackendAPI()) {
      applyLocalPromoFallback(code);
      return;
    }

    const subtotal = state.cart.reduce((sum, item) => sum + item.unitPrice * sanitizeQty(item.quantity), 0);
    try {
      const res = await window.fetch('api/validate_promo.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ code, subtotal })
      });
      const data = await res.json();

      if (!res.ok || !data.success || !data.promo) {
        state.promoCode = null;
        state.promoMeta = null;
        state.promoFeedback = {
          type: 'error',
          message: (data && data.message) ? data.message : `"${code}" is not valid. Try CRUNCH15.`
        };
        saveStateToStorage();
        renderCart();
        showToast('Invalid promo code', 'error');
        return;
      }

      state.promoCode = data.promo.code;
      state.promoMeta = {
        code: data.promo.code,
        rate: Number(data.promo.rate),
        label: data.promo.label,
        min_order: Number(data.promo.min_order || 0)
      };
      state.promoFeedback = {
        type: 'success',
        message: data.message || `${data.promo.code} applied (${data.promo.label})`
      };
      saveStateToStorage();
      renderCart();
      showToast(`${data.promo.code} applied — ${data.promo.label}!`);
    } catch (err) {
      // Network unavailable -> graceful local fallback
      applyLocalPromoFallback(code);
    }
  }

  function removePromoCode() {
    state.promoCode = null;
    state.promoMeta = null;
    state.promoFeedback = { type: null, message: '' };
    els.promoCodeInput.value = '';
    saveStateToStorage();
    renderCart();
    showToast('Promo code removed');
  }

  function openCartDrawer() {
    state.ui.isCartOpen = true;
    renderCart();
  }

  function closeCartDrawer() {
    state.ui.isCartOpen = false;
    renderCart();
  }

  let orderTrackerTimers = [];
  let orderPollTimer = null;

  function clearOrderTrackerTimers() {
    orderTrackerTimers.forEach((id) => clearTimeout(id));
    orderTrackerTimers = [];
    if (orderPollTimer) {
      clearInterval(orderPollTimer);
      orderPollTimer = null;
    }
  }

  function startOrderTrackerProgression() {
    clearOrderTrackerTimers();
    const delays = [2000, 4800, 8000];
    delays.forEach((delay, idx) => {
      const id = setTimeout(() => {
        if (!state.ui.isReceiptOpen || !state.receipt) return;
        const nextStage = idx + 1;
        if (state.receipt.stageIndex < nextStage) {
          state.receipt.stageIndex = nextStage;
          renderReceipt();
        }
      }, delay);
      orderTrackerTimers.push(id);
    });
  }

  function startLiveOrderPolling(orderCode) {
    clearOrderTrackerTimers();
    if (!canUseBackendAPI() || !orderCode) return;

    orderPollTimer = setInterval(async () => {
      if (!state.ui.isReceiptOpen || !state.receipt || !state.receipt.isPersisted) {
        clearOrderTrackerTimers();
        return;
      }
      try {
        const res = await window.fetch(`api/get_order_status.php?order_code=${encodeURIComponent(orderCode)}`, {
          headers: { Accept: 'application/json' }
        });
        if (!res.ok) return;
        const data = await res.json();
        if (data && data.success && data.order) {
          const nextIdx = STATUS_TO_STAGE_INDEX[data.order.status] ?? 0;
          if (state.receipt.stageIndex !== nextIdx) {
            state.receipt.stageIndex = nextIdx;
            renderReceipt();
          }
          if (data.order.status === 'completed') {
            clearOrderTrackerTimers();
          }
        }
      } catch (err) {
        // Silent retry on next interval
      }
    }, 5000);
  }

  function clearCartAfterOrder() {
    state.cart = [];
    state.promoCode = null;
    state.promoMeta = null;
    state.promoFeedback = { type: null, message: '' };
    els.promoCodeInput.value = '';
    saveStateToStorage();
  }

  function runOfflineSimulatedCheckout() {
    const summary = calculateCartSummary();
    const now = new Date();

    state.receipt = {
      orderNumber: `CB-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      timestamp: now.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
      items: state.cart.map((item) => ({ ...item })),
      summary,
      stageIndex: 0,
      isPersisted: false
    };

    state.ui.isCartOpen = false;
    state.ui.isReceiptOpen = true;
    renderCart();
    renderReceipt();
    startOrderTrackerProgression();
  }

  async function checkoutOrder() {
    if (state.cart.length === 0 || state.ui.isCheckingOut) return;

    if (!canUseBackendAPI()) {
      runOfflineSimulatedCheckout();
      return;
    }

    state.ui.isCheckingOut = true;
    els.checkoutBtn.disabled = true;

    try {
      const payload = {
        customer_name: 'Walk-In Guest',
        promo_code: state.promoCode || '',
        items: state.cart.map((item) => ({
          menu_id: item.productId,
          size_id: item.sizeId,
          spice_id: item.spiceId,
          topping_ids: item.toppingIds,
          item_notes: item.notes || '',
          quantity: sanitizeQty(item.quantity)
        }))
      };

      const res = await window.fetch('api/create_order.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (!res.ok || !data.success || !data.order) {
        showToast((data && data.message) || 'Checkout failed. Please review your bag.', 'error');
        return;
      }

      const dbOrder = data.order;
      state.receipt = {
        orderNumber: dbOrder.order_code,
        timestamp: dbOrder.created_at,
        items: dbOrder.items,
        summary: dbOrder.summary,
        stageIndex: STATUS_TO_STAGE_INDEX[dbOrder.status] ?? 0,
        isPersisted: true
      };

      clearCartAfterOrder();
      state.ui.isCartOpen = false;
      state.ui.isReceiptOpen = true;
      renderCart();
      renderReceipt();
      startLiveOrderPolling(dbOrder.order_code);
      showToast(`Order ${dbOrder.order_code} sent to kitchen!`);
    } catch (err) {
      // Network unreachable -> graceful offline fallback
      runOfflineSimulatedCheckout();
    } finally {
      state.ui.isCheckingOut = false;
      els.checkoutBtn.disabled = state.cart.length === 0;
    }
  }

  async function advanceOrderStage() {
    if (!state.receipt) return;
    const nextIdx = Math.min(
      ORDER_TRACKER_STAGES.length - 1,
      (state.receipt.stageIndex || 0) + 1
    );

    if (state.receipt.isPersisted && canUseBackendAPI()) {
      const nextStatus = STAGE_INDEX_TO_STATUS[nextIdx] || 'completed';
      try {
        const res = await window.fetch('api/update_order_status.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            order_code: state.receipt.orderNumber,
            status: nextStatus
          })
        });
        const data = await res.json();
        if (res.ok && data.success) {
          state.receipt.stageIndex = nextIdx;
          renderReceipt();
          return;
        }
      } catch (err) {
        // Fallback to local visual step if request fails
      }
    }

    state.receipt.stageIndex = nextIdx;
    renderReceipt();
  }

  function finishAndClearOrder() {
    clearOrderTrackerTimers();
    clearCartAfterOrder();
    state.ui.isReceiptOpen = false;
    state.receipt = null;
    renderCart();
    renderReceipt();
    showToast('Order complete! Kitchen is firing it up.');
  }

  function resetAllFilters() {
    state.filters.search = '';
    state.filters.category = 'all';
    state.filters.sort = 'popular';
    state.filters.tags = [];
    renderFilterBar();
    renderMenuGrid();
  }

  /* ---------- 11. EVENT DELEGATION & LISTENERS ---------- */
  function bindEventListeners() {
    // Capture-phase image error fallback
    document.addEventListener(
      'error',
      (event) => {
        const target = event.target;
        if (target && target.tagName === 'IMG' && !target.dataset.fallbackApplied) {
          target.dataset.fallbackApplied = 'true';
          target.src = FALLBACK_IMAGE;
        }
      },
      true
    );

    // Browser Back / Forward hash navigation
    window.addEventListener('hashchange', () => {
      const nextRoute = parseHashRoute(window.location.hash);
      transitionToRoute(nextRoute);
    });

    // Floating Back to Top button
    if (els.backToTopBtn) {
      els.backToTopBtn.addEventListener('click', () => {
        smoothScrollToTop();
      });
    }

    // Unified document delegation for route links, promo claim, and hero spotlight button
    document.addEventListener('click', (event) => {
      const navLink = event.target.closest('a[data-nav-link]');
      if (navLink) {
        const targetRoute = navLink.dataset.navLink;
        if (parseHashRoute(window.location.hash) === targetRoute) {
          event.preventDefault();
          closeMobileMenu({ immediate: true });
          smoothScrollToTop();
        }
        return;
      }

      const closeMobileTrigger = event.target.closest('[data-action="close-mobile-menu"]');
      if (closeMobileTrigger) {
        closeMobileMenu();
        return;
      }

      const claimBtn = event.target.closest('[data-action="claim-promo"]');
      if (claimBtn) {
        closeMobileMenu({ immediate: true });
        applyPromoCode('CRUNCH15');
        openCartDrawer();
        return;
      }

      const heroOrSectionTrigger = event.target.closest('section [data-action="open-modal"]');
      if (
        heroOrSectionTrigger &&
        !els.menuGrid.contains(heroOrSectionTrigger) &&
        !els.combosGrid.contains(heroOrSectionTrigger) &&
        !els.homeFeaturedGrid.contains(heroOrSectionTrigger)
      ) {
        openProductModal(heroOrSectionTrigger.dataset.productId);
      }
    });

    // Mobile Menu Toggle & Resize Cleanup
    els.mobileMenuToggleBtn.addEventListener('click', () => {
      if (state.ui.isMobileMenuOpen) {
        closeMobileMenu();
      } else {
        openMobileMenu();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth >= 768 && state.ui.isMobileMenuOpen) {
        closeMobileMenu({ immediate: true });
      }
    });

    // Search & Sort Inputs
    els.searchInput.addEventListener('input', (event) => {
      state.filters.search = event.target.value;
      renderFilterBar();
      renderMenuGrid();
    });

    els.clearSearchBtn.addEventListener('click', () => {
      state.filters.search = '';
      renderFilterBar();
      renderMenuGrid();
      els.searchInput.focus();
    });

    els.sortSelect.addEventListener('change', (event) => {
      state.filters.sort = event.target.value;
      renderMenuGrid();
    });

    // Category Tabs Delegation
    els.categoryTabs.addEventListener('click', (event) => {
      const tab = event.target.closest('[data-category]');
      if (!tab) return;
      state.filters.category = tab.dataset.category;
      renderFilterBar();
      renderMenuGrid();
    });

    // Quick-Filter Tag Chips Delegation
    els.quickFilterChips.addEventListener('click', (event) => {
      const chip = event.target.closest('[data-tag-chip]');
      if (!chip) return;
      const chipId = chip.dataset.tagChip;
      const idx = state.filters.tags.indexOf(chipId);
      if (idx > -1) {
        state.filters.tags.splice(idx, 1);
      } else {
        state.filters.tags.push(chipId);
      }
      renderFilterBar();
      renderMenuGrid();
    });

    // Shared Card Grid Handler (handles both Quick Add and Customize Modal cleanly)
    function handleCardGridClick(event) {
      const resetBtn = event.target.closest('[data-action="reset-filters"]');
      if (resetBtn) {
        resetAllFilters();
        return;
      }

      const quickBtn = event.target.closest('[data-action="quick-add"]');
      if (quickBtn) {
        quickAddProductToCart(quickBtn.dataset.productId, quickBtn);
        return;
      }

      const trigger = event.target.closest('[data-action="open-modal"]');
      if (trigger) {
        openProductModal(trigger.dataset.productId);
      }
    }

    function handleCardGridKeydown(event) {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const activeQuick = event.target.closest('[data-action="quick-add"]');
      if (activeQuick) return; // Native button handles Enter/Space
      const card = event.target.closest('article[data-action="open-modal"]');
      if (card) {
        event.preventDefault();
        openProductModal(card.dataset.productId);
      }
    }

    els.homeFeaturedGrid.addEventListener('click', handleCardGridClick);
    els.homeFeaturedGrid.addEventListener('keydown', handleCardGridKeydown);

    els.menuGrid.addEventListener('click', handleCardGridClick);
    els.menuGrid.addEventListener('keydown', handleCardGridKeydown);

    els.combosGrid.addEventListener('click', handleCardGridClick);
    els.combosGrid.addEventListener('keydown', handleCardGridKeydown);

    // Customization Modal Delegation
    els.customizeModal.addEventListener('click', (event) => {
      const target = event.target.closest('[data-action]');
      if (!target) return;
      const action = target.dataset.action;

      if (action === 'close-modal') {
        closeProductModal();
      } else if (action === 'select-size') {
        state.modal.sizeId = target.dataset.sizeId;
        renderModal();
      } else if (action === 'select-spice') {
        state.modal.spiceId = target.dataset.spiceId;
        renderModal();
      } else if (action === 'toggle-topping') {
        const tId = target.dataset.toppingId;
        const idx = state.modal.toppingIds.indexOf(tId);
        if (idx > -1) {
          state.modal.toppingIds.splice(idx, 1);
        } else {
          state.modal.toppingIds.push(tId);
        }
        renderModal();
      } else if (action === 'modal-qty-minus') {
        state.modal.quantity = Math.max(1, sanitizeQty(state.modal.quantity) - 1);
        renderModal();
      } else if (action === 'modal-qty-plus') {
        state.modal.quantity = sanitizeQty(state.modal.quantity + 1);
        renderModal();
      } else if (action === 'add-to-cart') {
        addModalItemToCart();
      }
    });

    els.modalNotesInput.addEventListener('input', (event) => {
      state.modal.notes = event.target.value.slice(0, MAX_NOTES_LENGTH);
      els.modalNotesCount.textContent = `${state.modal.notes.length}/${MAX_NOTES_LENGTH}`;
    });

    // Navbar Cart Button
    els.openCartBtn.addEventListener('click', openCartDrawer);

    // Cart Drawer Delegation
    els.cartDrawer.addEventListener('click', (event) => {
      const target = event.target.closest('[data-action]');
      if (!target) return;
      const action = target.dataset.action;
      const lineId = target.dataset.lineId;

      if (action === 'close-cart') {
        closeCartDrawer();
      } else if (action === 'close-cart-to-menu') {
        closeCartDrawer();
        navigateTo('menu');
      } else if (action === 'clear-cart') {
        state.cart = [];
        saveStateToStorage();
        renderCart();
        showToast('Bag cleared');
      } else if (action === 'remove-cart-item') {
        state.cart = state.cart.filter((item) => item.lineId !== lineId);
        saveStateToStorage();
        renderCart();
        showToast('Item removed from bag');
      } else if (action === 'cart-qty-minus') {
        const item = state.cart.find((i) => i.lineId === lineId);
        if (item) {
          item.quantity = Math.max(1, sanitizeQty(item.quantity) - 1);
          saveStateToStorage();
          renderCart();
        }
      } else if (action === 'cart-qty-plus') {
        const item = state.cart.find((i) => i.lineId === lineId);
        if (item) {
          item.quantity = sanitizeQty(item.quantity + 1);
          saveStateToStorage();
          renderCart();
        }
      } else if (action === 'quick-add-upsell') {
        quickAddProductToCart(target.dataset.productId);
      } else if (action === 'apply-promo') {
        applyPromoCode(els.promoCodeInput.value);
      } else if (action === 'remove-promo') {
        removePromoCode();
      } else if (action === 'checkout') {
        checkoutOrder();
      }
    });

    els.promoCodeInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        applyPromoCode(els.promoCodeInput.value);
      }
    });

    // Receipt & Live Order Tracker Delegation
    els.receiptModal.addEventListener('click', (event) => {
      const target = event.target.closest('[data-action]');
      if (!target) return;
      const action = target.dataset.action;

      if (action === 'advance-order-stage' && state.receipt) {
        advanceOrderStage();
      } else if (action === 'close-receipt' || action === 'new-order') {
        finishAndClearOrder();
      } else if (action === 'copy-receipt' && state.receipt) {
        const lines = [
          `CRUNCHBITE RECEIPT ${state.receipt.orderNumber}`,
          `Date: ${state.receipt.timestamp}`,
          `Status: ${ORDER_TRACKER_STAGES[state.receipt.stageIndex || 0].title}`,
          '---',
          ...state.receipt.items.map(
            (i) => `${i.quantity}x ${i.name} (${i.sizeLabel}, ${i.spiceLabel}) - ${formatRupiah(i.unitPrice * i.quantity)}`
          ),
          '---',
          `Subtotal: ${formatRupiah(state.receipt.summary.subtotal)}`,
          `Total Paid: ${formatRupiah(state.receipt.summary.grandTotal)}`
        ];
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(lines.join('\n'))
            .then(() => showToast('Receipt copied to clipboard'))
            .catch(() => showToast('Order #' + state.receipt.orderNumber + ' saved'));
        } else {
          showToast('Receipt ready: ' + state.receipt.orderNumber);
        }
      }
    });

    // Global Escape Key Handler (Topmost Overlay First)
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;

      if (state.ui.isReceiptOpen) {
        finishAndClearOrder();
      } else if (state.modal.isOpen) {
        closeProductModal();
      } else if (state.ui.isCartOpen) {
        closeCartDrawer();
      } else if (state.ui.isMobileMenuOpen) {
        closeMobileMenu();
      }
    });
  }

  /* ---------- 12. BOOTSTRAP ---------- */
  function init() {
    loadStateFromStorage();
    tagEditorialReveals();
    initSmoothScroll();
    const initialRoute = parseHashRoute(window.location.hash);
    bindEventListeners();
    renderHomeFeatured();
    renderFilterBar();
    renderMenuGrid();
    renderCombosGrid();
    renderCart();
    transitionToRoute(initialRoute, { instant: true });
    refreshIcons();
    loadMenusFromAPI();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
