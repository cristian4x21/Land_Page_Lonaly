// ==========================================================================
// LOANY DETALLES — E-COMMERCE CORE, GLASSMORPHISM UI, CAROUSEL, THEME & MOTION
// ==========================================================================

import { PRODUCTS } from '../data/products.js';

const CONFIG = {
  whatsappNumber: '51904156666',
  currencySymbol: 'S/. ',
  storePickupAddress: 'Galerías Qori Wasi • Stand 218 – 2do piso'
};

// ==========================================================================
// GOOGLE ANALYTICS 4 (G-BJ63CJWRQ2)
// ==========================================================================
function trackGA4Event(eventName, params = {}) {
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, params);
    }
  } catch (e) {
    // Silencioso en caso de adblock
  }
}

// ==========================================================================
// ARREGLOS INSIGNIA PARA CARRUSEL & HERO MOCKUP
// ==========================================================================
const FLAGSHIP_BOUQUET_IDS = [
  'ramo-buchon-frase',
  'ramo-adriana',
  'ramo-con-cinco-peonias',
  'ramo-amor-verdadero',
  'ramo-eterno-rapunzel',
  'ramo-gatito'
];

const WEEKLY_POPULAR_IDS = [
  'ramo-adriana',
  'ramo-con-cinco-peonias',
  'ramo-buchon-frase',
  'ramo-gatito'
];

let cart = [];
let currentFilter = 'todos';
let searchQuery = '';
let currentOrderMode = 'delivery';
let currentSlideIndex = 0;
let carouselAutoplayTimer = null;
let carouselItems = [];
let revealObserver = null;

// ==========================================================================
// INICIALIZACIÓN
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
  loadCartFromStorage();
  initThemeToggle();
  initCarousel();
  initDatePickers();
  initLiveDemandAlert();
  renderPopularDates();
  renderProducts();
  setupEventListeners();
  initMagneticButtons();
  initScrollReveal();
  updateCartUI();
});

// ==========================================================================
// TEMA CLARO / OSCURO (TOGGLE SWITCH SINCRONIZADO HEADER + DRAWER)
// ==========================================================================
function initThemeToggle() {
  const toggles = [
    document.getElementById('theme-toggle'),
    document.getElementById('theme-toggle-drawer')
  ].filter(Boolean);

  const applyTheme = (theme, persist = false) => {
    document.documentElement.setAttribute('data-theme', theme);
    const isDark = theme === 'dark';
    toggles.forEach(btn => {
      btn.setAttribute('aria-checked', String(isDark));
    });
    if (persist) {
      try {
        localStorage.setItem('loany_theme', theme);
      } catch (e) {}
    }
  };

  const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
  applyTheme(currentTheme, false);

  toggles.forEach(btn => {
    btn.addEventListener('click', () => {
      const nextTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(nextTheme, true);
      showToast(nextTheme === 'dark' ? 'Modo oscuro activado' : 'Modo claro activado');
    });
  });
}

// ==========================================================================
// CARRUSEL MEJORADO + SINCRONIZACIÓN CON HERO MOCKUP
// ==========================================================================
function getSlidesPerView() {
  if (window.innerWidth <= 768) return 1;
  if (window.innerWidth <= 1120) return 2;
  return 3;
}

function initCarousel() {
  const track = document.getElementById('carousel-track');
  const dotsWrap = document.getElementById('carousel-dots');
  const prevBtn = document.getElementById('carousel-prev');
  const nextBtn = document.getElementById('carousel-next');
  const viewport = document.getElementById('carousel-viewport');

  carouselItems = FLAGSHIP_BOUQUET_IDS
    .map(id => PRODUCTS.find(p => p.id === id))
    .filter(Boolean);

  if (!track || carouselItems.length === 0) return;

  track.innerHTML = carouselItems.map((p, idx) => {
    const priceLabel = `${CONFIG.currencySymbol}${p.price.toFixed(2)}`;
    const badgeText = p.tag || (p.freeDelivery ? 'Envío Gratis' : 'Insignia');
    return `
      <article class="carousel-slide ${idx === 0 ? 'is-active' : ''}" data-slide-index="${idx}" onclick="selectHeroCarouselSlide(${idx})">
        <div class="carousel-slide-media">
          <span class="carousel-slide-badge">${badgeText}</span>
          <img src="${p.image}" alt="${p.name}" decoding="async">
        </div>
        <div class="carousel-slide-body">
          <span class="carousel-slide-cat">${p.categoryLabel}</span>
          <h3 class="carousel-slide-title">${p.name}</h3>
          <div class="carousel-slide-foot">
            <span class="carousel-slide-price">${priceLabel}</span>
            <div class="carousel-slide-actions">
              <button type="button" class="btn-add-cart" title="Añadir al carrito" onclick="event.stopPropagation(); addToCart('${p.id}')">
                <i class="fa-solid fa-bag-shopping"></i>
              </button>
              <button type="button" class="btn-order-wa" title="Ver detalles" onclick="event.stopPropagation(); openProductModal('${p.id}')">
                <span>Ver</span>
                <i class="fa-solid fa-arrow-right"></i>
              </button>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('');

  if (dotsWrap) {
    dotsWrap.innerHTML = carouselItems.map((p, idx) => `
      <button
        type="button"
        class="carousel-dot ${idx === 0 ? 'active' : ''}"
        aria-label="Ver ${p.name}"
        aria-selected="${idx === 0 ? 'true' : 'false'}"
        onclick="selectHeroCarouselSlide(${idx})"
      ></button>
    `).join('');
  }

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      goToSlide(currentSlideIndex - 1);
      restartCarouselAutoplay();
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      goToSlide(currentSlideIndex + 1);
      restartCarouselAutoplay();
    });
  }

  // Soporte táctil swipe en móvil
  if (viewport) {
    let touchStartX = 0;
    viewport.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].clientX;
      stopCarouselAutoplay();
    }, { passive: true });

    viewport.addEventListener('touchend', (e) => {
      const deltaX = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(deltaX) > 40) {
        goToSlide(deltaX < 0 ? currentSlideIndex + 1 : currentSlideIndex - 1);
      }
      restartCarouselAutoplay();
    }, { passive: true });

    viewport.addEventListener('mouseenter', stopCarouselAutoplay);
    viewport.addEventListener('mouseleave', startCarouselAutoplay);
  }

  const heroMockup = document.getElementById('hero-mockup-card');
  if (heroMockup) {
    heroMockup.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openCurrentHeroBouquet();
      }
    });
    heroMockup.addEventListener('mouseenter', stopCarouselAutoplay);
    heroMockup.addEventListener('mouseleave', startCarouselAutoplay);
  }

  window.addEventListener('resize', () => updateCarouselPosition());
  goToSlide(0, true);
  startCarouselAutoplay();
}

function goToSlide(index, skipHeroAnim = false) {
  if (carouselItems.length === 0) return;
  const total = carouselItems.length;
  currentSlideIndex = ((index % total) + total) % total;

  updateCarouselPosition();
  syncHeroMockup(carouselItems[currentSlideIndex], skipHeroAnim);
}

function updateCarouselPosition() {
  const track = document.getElementById('carousel-track');
  const slides = document.querySelectorAll('.carousel-slide');
  const dots = document.querySelectorAll('.carousel-dot');
  const counterEl = document.getElementById('carousel-counter');
  const progressFill = document.getElementById('carousel-progress-fill');

  if (!track || slides.length === 0) return;

  const perView = getSlidesPerView();
  const maxOffsetIndex = Math.max(0, carouselItems.length - perView);
  const translateIndex = Math.min(currentSlideIndex, maxOffsetIndex);
  const firstSlide = slides[0];
  const gapPx = parseFloat(getComputedStyle(track).gap) || 24;
  const stepWidth = firstSlide.getBoundingClientRect().width + gapPx;

  track.style.transform = `translateX(-${translateIndex * stepWidth}px)`;

  slides.forEach((slide, idx) => {
    slide.classList.toggle('is-active', idx === currentSlideIndex);
  });

  dots.forEach((dot, idx) => {
    const active = idx === currentSlideIndex;
    dot.classList.toggle('active', active);
    dot.setAttribute('aria-selected', String(active));
  });

  if (counterEl) {
    const padCurrent = String(currentSlideIndex + 1).padStart(2, '0');
    const padTotal = String(carouselItems.length).padStart(2, '0');
    counterEl.textContent = `${padCurrent} / ${padTotal}`;
  }

  if (progressFill) {
    const pct = ((currentSlideIndex + 1) / carouselItems.length) * 100;
    progressFill.style.width = `${pct}%`;
  }
}

function syncHeroMockup(bouquet, immediate = false) {
  if (!bouquet) return;
  const imgEl = document.getElementById('hero-display-img');
  const titleEl = document.getElementById('hero-price-title');
  const priceEl = document.getElementById('hero-price-amount');
  const catEl = document.getElementById('hero-mockup-category');
  const ratingEl = document.getElementById('hero-badge-rating');

  const applyData = () => {
    if (imgEl) {
      imgEl.src = bouquet.image;
      imgEl.alt = bouquet.name;
    }
    if (titleEl) titleEl.textContent = bouquet.name;
    if (catEl) catEl.textContent = bouquet.categoryLabel;
    if (ratingEl) {
      ratingEl.innerHTML = `<i class="fa-solid fa-star"></i> ${bouquet.rating.toFixed(1)} (${bouquet.reviewsCount} reseñas)`;
    }
    if (priceEl) {
      if (bouquet.originalPrice) {
        priceEl.innerHTML = `<del style="font-size: 0.9rem; opacity: 0.65; margin-right: 6px;">${CONFIG.currencySymbol}${bouquet.originalPrice.toFixed(2)}</del>${CONFIG.currencySymbol}${bouquet.price.toFixed(2)}`;
      } else {
        priceEl.textContent = `${CONFIG.currencySymbol}${bouquet.price.toFixed(2)}`;
      }
    }
  };

  if (immediate || !imgEl) {
    applyData();
    return;
  }

  imgEl.style.opacity = '0';
  imgEl.style.transform = 'translateY(12px) scale(0.96)';
  setTimeout(() => {
    applyData();
    imgEl.style.opacity = '1';
    imgEl.style.transform = 'translateY(0) scale(1)';
  }, 200);
}

function startCarouselAutoplay() {
  stopCarouselAutoplay();
  carouselAutoplayTimer = setInterval(() => {
    goToSlide(currentSlideIndex + 1);
  }, 5500);
}

function stopCarouselAutoplay() {
  if (carouselAutoplayTimer) {
    clearInterval(carouselAutoplayTimer);
    carouselAutoplayTimer = null;
  }
}

function restartCarouselAutoplay() {
  stopCarouselAutoplay();
  startCarouselAutoplay();
}

window.selectHeroCarouselSlide = function(index) {
  goToSlide(index);
  restartCarouselAutoplay();
};

window.openCurrentHeroBouquet = function() {
  const current = carouselItems[currentSlideIndex];
  if (current) {
    openProductModal(current.id);
  }
};

// ==========================================================================
// MAGNETIC BUTTONS
// ==========================================================================
function initMagneticButtons() {
  const supportsFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!supportsFinePointer || reducedMotion) return;

  const magneticBtns = document.querySelectorAll('[data-magnetic]');
  magneticBtns.forEach(btn => {
    const inner = btn.querySelector('.magnetic-inner');
    btn.addEventListener('pointermove', (e) => {
      const rect = btn.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width - 0.5;
      const relY = (e.clientY - rect.top) / rect.height - 0.5;
      const moveX = Math.max(-10, Math.min(10, relX * 20));
      const moveY = Math.max(-8, Math.min(8, relY * 16));
      btn.style.transform = `translate3d(${moveX}px, ${moveY}px, 0)`;
      if (inner) {
        inner.style.transform = `translate3d(${moveX * 0.35}px, ${moveY * 0.35}px, 0)`;
      }
    });

    btn.addEventListener('pointerleave', () => {
      btn.style.transform = '';
      if (inner) {
        inner.style.transform = '';
      }
    });
  });
}

// ==========================================================================
// SCROLL REVEAL (INTERSECTION OBSERVER)
// ==========================================================================
function initScrollReveal() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const targets = document.querySelectorAll('[data-reveal]');

  if (reducedMotion || !('IntersectionObserver' in window)) {
    targets.forEach(el => el.classList.add('is-revealed'));
    return;
  }

  if (!revealObserver) {
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -32px 0px' });
  }

  targets.forEach(el => {
    if (!el.classList.contains('is-revealed')) {
      revealObserver.observe(el);
    }
  });
}

// ==========================================================================
// SELECTOR DE MODALIDAD DEL CARRITO
// ==========================================================================
window.setOrderMode = function(mode) {
  currentOrderMode = mode;
  const btnDelivery = document.getElementById('btn-mode-delivery');
  const btnRecojo = document.getElementById('btn-mode-recojo');
  const deliveryFields = document.getElementById('cart-delivery-fields');
  const pickupFields = document.getElementById('cart-pickup-fields');

  if (mode === 'delivery') {
    if (btnDelivery) btnDelivery.classList.add('active');
    if (btnRecojo) btnRecojo.classList.remove('active');
    if (deliveryFields) deliveryFields.style.display = 'flex';
    if (pickupFields) pickupFields.style.display = 'none';
  } else {
    if (btnRecojo) btnRecojo.classList.add('active');
    if (btnDelivery) btnDelivery.classList.remove('active');
    if (deliveryFields) deliveryFields.style.display = 'none';
    if (pickupFields) pickupFields.style.display = 'flex';
  }
};

function initDatePickers() {
  const today = new Date().toISOString().split('T')[0];
  const deliveryDateInput = document.getElementById('delivery-date');
  const pickupDateInput = document.getElementById('pickup-date');

  if (deliveryDateInput) {
    deliveryDateInput.min = today;
    if (!deliveryDateInput.value) deliveryDateInput.value = today;
  }
  if (pickupDateInput) {
    pickupDateInput.min = today;
    if (!pickupDateInput.value) pickupDateInput.value = today;
  }
}

// ==========================================================================
// RENDERIZADO DEL CATÁLOGO (12 COLUMNAS)
// ==========================================================================
function renderProducts() {
  const grid = document.getElementById('products-grid');
  if (!grid) return;

  const filtered = PRODUCTS.filter(p => {
    const matchesCategory =
      currentFilter === 'todos' ||
      (currentFilter === 'gratis' && p.freeDelivery) ||
      (currentFilter === 'populares' && (p.featured || WEEKLY_POPULAR_IDS.includes(p.id))) ||
      p.category === currentFilter;

    const q = searchQuery.toLowerCase();
    const matchesSearch =
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.categoryLabel.toLowerCase().includes(q);

    return matchesCategory && matchesSearch;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="empty-catalog-box">
        <h4>No se encontraron arreglos florales</h4>
        <p>Prueba con otra búsqueda o explora todas las categorías del catálogo.</p>
        <button type="button" onclick="setFilter('todos')" class="btn-primary" style="margin-top: 16px;">Ver Catálogo Completo</button>
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered.map((p, index) => {
    const isQuote = p.isQuoteOnly || p.price === 0;
    const priceDisplay = isQuote
      ? `<span class="product-price quote-price"><i class="fa-brands fa-whatsapp"></i> A Consultar</span>`
      : `<span class="product-price">${CONFIG.currencySymbol}${p.price.toFixed(2)}</span>`;
    const pricePrefix = isQuote ? 'Cotización' : 'Precio';
    const waBtnText = isQuote ? 'Cotizar' : 'Pedir';
    const waBtnTitle = isQuote ? 'Cotizar por WhatsApp' : 'Pedir por WhatsApp';
    const addCartTitle = isQuote ? 'Añadir para Cotizar' : 'Añadir al Carrito';

    const oldPriceDisplay = p.originalPrice
      ? `<span class="product-price-old"><del>${CONFIG.currencySymbol}${p.originalPrice.toFixed(2)}</del></span>`
      : '';

    const deliveryNoteDisplay = p.freeDelivery
      ? `<div class="product-delivery-note"><i class="fa-solid fa-truck-fast"></i> <span>Envío gratis • Consultar cobertura</span></div>`
      : '';

    const delayMs = Math.min(index * 20, 80);

    return `
      <article class="col-span-3 col-md-6 col-sm-12 product-card" data-id="${p.id}" data-reveal="up" style="transition-delay: ${delayMs}ms;">
        <div class="product-thumb-container">
          <div class="product-badge-stack">
            ${p.featured ? `<span class="badge-tag badge-popular"><i class="fa-solid fa-fire"></i> ${p.tag || 'Popular'}</span>` : (p.tag ? `<span class="badge-tag">${p.tag}</span>` : '')}
            ${p.freeDelivery ? `<span class="badge-delivery"><i class="fa-solid fa-truck-fast"></i> Envío Gratis</span>` : ''}
          </div>
          <img src="${p.image}" alt="${p.name}" class="product-img" loading="lazy" decoding="async">
          <button type="button" class="btn-quick-view" onclick="openProductModal('${p.id}')">
            Ver Detalles
          </button>
        </div>

        <div class="product-body">
          <span class="product-category-label">${p.categoryLabel}</span>
          <h3 class="product-name">${p.name}</h3>

          <div class="product-rating">
            <span class="stars-row" aria-hidden="true">
              <i class="fa-solid fa-star"></i>
              <i class="fa-solid fa-star"></i>
              <i class="fa-solid fa-star"></i>
              <i class="fa-solid fa-star"></i>
              <i class="fa-solid fa-star"></i>
            </span>
            <span class="rating-num">${p.rating}</span>
            <span class="rating-count">(${p.reviewsCount})</span>
          </div>

          <p class="product-desc">${p.description}</p>
          ${deliveryNoteDisplay}

          <div class="product-footer">
            <div>
              <span class="product-price-prefix">${pricePrefix}</span>
              <div class="product-price-row">
                ${oldPriceDisplay}
                ${priceDisplay}
              </div>
            </div>

            <div class="product-actions">
              <button type="button" class="btn-add-cart" title="${addCartTitle}" aria-label="${addCartTitle}" onclick="addToCart('${p.id}')">
                <i class="fa-solid fa-bag-shopping"></i>
              </button>
              <button type="button" class="btn-order-wa" title="${waBtnTitle}" onclick="orderDirectWhatsApp('${p.id}')">
                <i class="fa-brands fa-whatsapp"></i>
                <span>${waBtnText}</span>
              </button>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('');

  initScrollReveal();
}

// ==========================================================================
// RENDERIZADO DE POPULARES DE LA SEMANA
// ==========================================================================
function renderPopularDates() {
  const container = document.getElementById('special-dates-grid');
  if (!container) return;

  const populars = WEEKLY_POPULAR_IDS
    .map(id => PRODUCTS.find(p => p.id === id))
    .filter(Boolean);

  container.innerHTML = populars.map(p => `
    <div class="col-span-3 col-md-6 col-sm-12 popular-alert-card" onclick="openProductModal('${p.id}')">
      <div class="popular-card-badge">
        <i class="fa-solid fa-fire"></i> ${p.tag || 'Tendencia'}
      </div>
      <div class="popular-card-img-wrap">
        <img src="${p.image}" alt="${p.name}" loading="lazy" decoding="async">
      </div>
      <div class="popular-card-body">
        <span class="popular-card-tag">${p.categoryLabel}</span>
        <h3 class="popular-card-name">${p.name}</h3>
        ${p.freeDelivery ? `<span class="popular-card-delivery-hint"><i class="fa-solid fa-truck-fast"></i> Envío gratis (consultar cobertura)</span>` : ''}
        <div class="popular-card-footer">
          <div>
            ${p.originalPrice ? `<span class="popular-card-old-price"><del>${CONFIG.currencySymbol}${p.originalPrice.toFixed(2)}</del></span>` : ''}
            <span class="popular-card-price">${CONFIG.currencySymbol}${p.price.toFixed(2)}</span>
          </div>
          <button type="button" class="btn-popular-action" onclick="event.stopPropagation(); orderDirectWhatsApp('${p.id}')">
            <i class="fa-brands fa-whatsapp"></i>
            <span>Pedir</span>
          </button>
        </div>
      </div>
    </div>
  `).join('');
}

// ==========================================================================
// FILTROS Y OCASIONES
// ==========================================================================
window.setFilter = function(filterCategory) {
  currentFilter = filterCategory;
  const tabs = document.querySelectorAll('.filter-tab');
  tabs.forEach(tab => {
    tab.classList.toggle('active', tab.dataset.filter === filterCategory);
  });

  const grid = document.getElementById('products-grid');
  if (grid) {
    grid.classList.add('is-filtering');
    setTimeout(() => {
      renderProducts();
      grid.classList.remove('is-filtering');
    }, 120);
  } else {
    renderProducts();
  }

  const catalogEl = document.getElementById('catalogo');
  if (catalogEl && (window.scrollY > catalogEl.offsetTop + 400 || window.scrollY < catalogEl.offsetTop - 240)) {
    catalogEl.scrollIntoView({ behavior: 'smooth' });
  }
};

window.filterByOccasion = function(occasionName) {
  if (occasionName.includes('Amor') || occasionName.includes('Aniversario')) {
    setFilter('buchones');
  } else if (occasionName.includes('Eterno')) {
    setFilter('eternos');
  } else if (occasionName.includes('Sorpresa')) {
    setFilter('sanrio');
  } else {
    setFilter('naturales');
  }
  showToast(`Catálogo filtrado para: ${occasionName}`);
};

// ==========================================================================
// GESTIÓN DEL CARRITO & DRAWERS
// ==========================================================================
window.addToCart = function(productId, showDrawer = true) {
  const product = PRODUCTS.find(p => p.id === productId);
  if (!product) return;

  const existingItem = cart.find(item => item.id === productId);
  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: product.price,
      isQuoteOnly: !!(product.isQuoteOnly || product.price === 0),
      image: product.image,
      categoryLabel: product.categoryLabel,
      freeDelivery: product.freeDelivery,
      quantity: 1
    });
  }

  saveCartToStorage();
  updateCartUI();
  showToast(`«${product.name}» añadido al pedido`);

  trackGA4Event('add_to_cart', {
    currency: 'PEN',
    value: product.price || 0,
    items: [{
      item_id: product.id,
      item_name: product.name,
      item_category: product.categoryLabel,
      price: product.price || 0,
      quantity: 1
    }]
  });

  if (showDrawer) {
    openCartDrawer();
  }
};

window.updateCartQuantity = function(productId, delta) {
  const itemIndex = cart.findIndex(item => item.id === productId);
  if (itemIndex === -1) return;

  cart[itemIndex].quantity += delta;
  if (cart[itemIndex].quantity <= 0) {
    cart.splice(itemIndex, 1);
  }

  saveCartToStorage();
  updateCartUI();
};

window.removeFromCart = function(productId) {
  cart = cart.filter(item => item.id !== productId);
  saveCartToStorage();
  updateCartUI();
  showToast('Artículo retirado del pedido');
};

function updateCartUI() {
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const hasQuoteOnly = cart.some(item => item.isQuoteOnly || item.price === 0);

  document.querySelectorAll('.cart-counter-value').forEach(el => {
    el.textContent = totalItems;
  });

  const totalEl = document.getElementById('cart-total');
  if (totalEl) {
    if (subtotal > 0 && hasQuoteOnly) {
      totalEl.innerHTML = `${CONFIG.currencySymbol}${subtotal.toFixed(2)} <span style="font-size: 0.74rem; display: block; font-weight: 600;">(+ detalles por cotizar)</span>`;
    } else if (subtotal === 0 && hasQuoteOnly) {
      totalEl.innerHTML = `<span style="font-size: 0.96rem;"><i class="fa-brands fa-whatsapp"></i> A cotizar por WhatsApp</span>`;
    } else {
      totalEl.textContent = `${CONFIG.currencySymbol}${subtotal.toFixed(2)}`;
    }
  }

  const drawerItems = document.getElementById('cart-drawer-items');
  const btnCheckout = document.getElementById('btn-checkout-wa');
  const cartFooter = document.getElementById('cart-drawer-footer');
  if (!drawerItems) return;

  if (cart.length === 0) {
    if (cartFooter) cartFooter.style.display = 'none';
    drawerItems.innerHTML = `
      <div class="cart-empty-state">
        <i class="fa-solid fa-basket-shopping"></i>
        <h4>Tu carrito está vacío</h4>
        <p>Explora nuestro catálogo y elige el arreglo ideal para sorprender hoy.</p>
        <button type="button" onclick="closeCartDrawer(); setFilter('todos');" class="btn-primary" style="margin-top: 16px;">Explorar Arreglos</button>
      </div>
    `;
    if (btnCheckout) {
      btnCheckout.disabled = true;
    }
  } else {
    if (cartFooter) cartFooter.style.display = 'flex';
    if (btnCheckout) {
      btnCheckout.disabled = false;
    }

    drawerItems.innerHTML = cart.map(item => {
      const isQuote = item.isQuoteOnly || item.price === 0;
      const priceDisplay = isQuote
        ? `<div class="cart-item-price"><i class="fa-brands fa-whatsapp"></i> A consultar</div>`
        : `<div class="cart-item-price">${CONFIG.currencySymbol}${item.price.toFixed(2)} c/u</div>`;

      return `
        <div class="cart-item-row">
          <img src="${item.image}" alt="${item.name}" class="cart-item-img">
          <div class="cart-item-info">
            <h5 class="cart-item-title">${item.name}</h5>
            ${priceDisplay}
            <div class="cart-item-qty">
              <button type="button" class="qty-btn" onclick="updateCartQuantity('${item.id}', -1)" aria-label="Disminuir">−</button>
              <span class="qty-val">${item.quantity}</span>
              <button type="button" class="qty-btn" onclick="updateCartQuantity('${item.id}', 1)" aria-label="Aumentar">+</button>
            </div>
          </div>
          <button type="button" class="cart-item-remove" title="Eliminar artículo" onclick="removeFromCart('${item.id}')" aria-label="Eliminar">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </div>
      `;
    }).join('');
  }
}

function saveCartToStorage() {
  try { localStorage.setItem('loany_cart_v2', JSON.stringify(cart)); } catch (e) {}
}

function loadCartFromStorage() {
  try {
    const saved = localStorage.getItem('loany_cart_v2');
    const parsed = saved ? JSON.parse(saved) : [];
    cart = Array.isArray(parsed)
      ? parsed.map(item => ({
          ...item,
          image: typeof item.image === 'string'
            ? item.image.replace(/\.(png|jpe?g)$/i, '.webp')
            : item.image
        }))
      : [];
  } catch (e) {
    cart = [];
  }
}

window.openMobileNav = function() {
  const overlay = document.getElementById('mobile-nav-overlay');
  const btn = document.getElementById('btn-hamburger-menu');
  if (overlay) {
    overlay.classList.add('active');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  if (btn) btn.setAttribute('aria-expanded', 'true');
  const elAlert = document.getElementById('live-popular-alert');
  if (elAlert) elAlert.classList.remove('show');
};

window.closeMobileNav = function() {
  const overlay = document.getElementById('mobile-nav-overlay');
  const btn = document.getElementById('btn-hamburger-menu');
  if (overlay) {
    overlay.classList.remove('active');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
  if (btn) btn.setAttribute('aria-expanded', 'false');
};

window.openCartDrawer = function() {
  const overlay = document.getElementById('cart-drawer-overlay');
  if (overlay) {
    overlay.classList.add('active');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  const elAlert = document.getElementById('live-popular-alert');
  if (elAlert) elAlert.classList.remove('show');
};

window.closeCartDrawer = function() {
  const overlay = document.getElementById('cart-drawer-overlay');
  if (overlay) {
    overlay.classList.remove('active');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
};

// ==========================================================================
// CHECKOUT & CONSULTAS WHATSAPP
// ==========================================================================
window.checkoutViaWhatsApp = function() {
  if (cart.length === 0) {
    showToast('Tu carrito se encuentra vacío');
    return;
  }

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const hasQuoteOnly = cart.some(item => item.isQuoteOnly || item.price === 0);
  const dedicationInput = document.getElementById('cart-dedication');
  const dedicationText = dedicationInput ? dedicationInput.value.trim() : '';

  const itemsListText = cart.map(item => {
    if (item.isQuoteOnly || item.price === 0) {
      return `• ${item.quantity}x ${item.name} (Precio a cotizar / Edición en tendencia)`;
    }
    return `• ${item.quantity}x ${item.name} (${CONFIG.currencySymbol}${item.price} c/u) = ${CONFIG.currencySymbol}${item.price * item.quantity}`;
  }).join('\n');

  let totalText = `${CONFIG.currencySymbol}${subtotal.toFixed(2)}`;
  if (subtotal > 0 && hasQuoteOnly) {
    totalText += ' (+ detalles en tendencia a cotizar por WhatsApp)';
  } else if (subtotal === 0 && hasQuoteOnly) {
    totalText = 'A cotizar por WhatsApp (Edición en tendencia)';
  }

  let orderDetailsSection = '';

  if (currentOrderMode === 'delivery') {
    const nameInput = document.getElementById('delivery-name');
    const phoneInput = document.getElementById('delivery-phone');
    const dateInput = document.getElementById('delivery-date');
    const addressInput = document.getElementById('delivery-address');
    const refInput = document.getElementById('delivery-ref');
    const timeSelect = document.getElementById('delivery-time');

    const name = nameInput ? nameInput.value.trim() : '';
    const phone = phoneInput ? phoneInput.value.trim() : '';
    const date = dateInput ? dateInput.value : '';
    const address = addressInput ? addressInput.value.trim() : '';
    const ref = refInput ? refInput.value.trim() : '';
    const time = timeSelect ? timeSelect.value : 'A coordinar';

    if (!name) {
      if (nameInput) {
        nameInput.focus();
        nameInput.style.borderColor = 'var(--accent)';
      }
      showToast('Ingresa el nombre de quien recibe');
      return;
    }

    if (!address) {
      if (addressInput) {
        addressInput.focus();
        addressInput.style.borderColor = 'var(--accent)';
      }
      showToast('Ingresa la dirección exacta de entrega');
      return;
    }

    orderDetailsSection =
`MODALIDAD: Entrega por Delivery a Domicilio
• Destinatario: ${name}
• Celular de contacto: ${phone || 'Por confirmar'}
• Dirección: ${address}
${ref ? `• Referencia: ${ref}` : ''}
• Fecha de entrega: ${date || 'A convenir'}
• Horario preferente: ${time}`;
  } else {
    const nameInput = document.getElementById('pickup-name');
    const phoneInput = document.getElementById('pickup-phone');
    const dateInput = document.getElementById('pickup-date');
    const timeSelect = document.getElementById('pickup-time');

    const name = nameInput ? nameInput.value.trim() : '';
    const phone = phoneInput ? phoneInput.value.trim() : '';
    const date = dateInput ? dateInput.value : '';
    const time = timeSelect ? timeSelect.value : 'A coordinar';

    if (!name) {
      if (nameInput) {
        nameInput.focus();
        nameInput.style.borderColor = 'var(--accent)';
      }
      showToast('Ingresa el nombre de quien retira');
      return;
    }

    orderDetailsSection =
`MODALIDAD: Recojo en Tienda
• Punto de entrega: ${CONFIG.storePickupAddress}
• Persona que recoge: ${name}
• Celular de contacto: ${phone || 'Por confirmar'}
• Fecha estimada: ${date || 'A convenir'}
• Horario estimado: ${time}`;
  }

  const dedicationSection = dedicationText
    ? `TARJETA DEDICATORIA:\n"${dedicationText}"`
    : `TARJETA DEDICATORIA:\n(Sin dedicatoria adicional / Coordinar por chat)`;

  const fullMessage =
`Estimados Loany Detalles,
Deseo formalizar el siguiente pedido desde su plataforma web:

RESUMEN DEL PEDIDO:
${itemsListText}

TOTAL ESTIMADO: ${totalText}

${orderDetailsSection}

${dedicationSection}

Quedo a la espera de su confirmación para proceder con el abono vía Yape / Plin / Transferencia. Muchas gracias.`;

  const url = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(fullMessage)}`;
  trackGA4Event('begin_checkout', {
    currency: 'PEN',
    value: subtotal,
    items: cart.map(item => ({
      item_id: item.id,
      item_name: item.name,
      price: item.price || 0,
      quantity: item.quantity
    }))
  });
  window.open(url, '_blank');
};

window.orderDirectWhatsApp = function(productId) {
  const product = PRODUCTS.find(p => p.id === productId);
  if (!product) return;

  const isQuote = product.isQuoteOnly || product.price === 0;
  let msg = '';

  if (isQuote) {
    msg =
`Estimados Loany Detalles,
Deseo consultar precio, disponibilidad y opciones de entrega del siguiente detalle en tendencia:

• Producto: ${product.name}
• Categoría: ${product.categoryLabel}
• Referencia: Edición Popular / En Tendencia
• Descripción: ${product.description}

Agradeceré me brinden la cotización correspondiente y los detalles para realizar el pedido. Muchas gracias.`;
  } else {
    const formattedPrice = product.price.toFixed(2);
    const oldPriceText = product.originalPrice ? ` (Antes: ${CONFIG.currencySymbol}${product.originalPrice.toFixed(2)})` : '';
    msg =
`Estimados Loany Detalles,
Deseo consultar disponibilidad y confirmar el siguiente arreglo floral:

• Producto: ${product.name}
• Precio: ${CONFIG.currencySymbol}${formattedPrice}${oldPriceText}
• Características: ${product.description}
${product.freeDelivery ? '• Beneficio: Envío gratis (consultar cobertura de entrega)' : ''}

Agradeceré me brinden los detalles para la entrega y los datos de pago. Muchas gracias.`;
  }

  const url = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(msg)}`;
  trackGA4Event('generate_lead', {
    currency: 'PEN',
    value: product.price || 0,
    item_id: product.id,
    item_name: product.name,
    category: product.categoryLabel
  });
  window.open(url, '_blank');
};

// ==========================================================================
// MODAL DE DETALLES DEL PRODUCTO
// ==========================================================================
window.openProductModal = function(productId) {
  const product = PRODUCTS.find(p => p.id === productId);
  const modalOverlay = document.getElementById('product-modal-overlay');
  if (!product || !modalOverlay) return;

  const elAlert = document.getElementById('live-popular-alert');
  if (elAlert) elAlert.classList.remove('show');

  trackGA4Event('view_item', {
    currency: 'PEN',
    value: product.price || 0,
    items: [{
      item_id: product.id,
      item_name: product.name,
      item_category: product.categoryLabel,
      price: product.price || 0
    }]
  });

  const isQuote = product.isQuoteOnly || product.price === 0;
  document.getElementById('modal-img').src = product.image;
  document.getElementById('modal-img').alt = product.name;
  document.getElementById('modal-title').textContent = product.name;

  const modalPriceEl = document.getElementById('modal-price');
  if (modalPriceEl) {
    if (isQuote) {
      modalPriceEl.innerHTML = `<span style="font-size: 1.1rem; font-family: var(--font-sans);"><i class="fa-brands fa-whatsapp"></i> Precio a consultar por WhatsApp</span>`;
    } else if (product.originalPrice) {
      modalPriceEl.innerHTML = `
        <span style="font-size: 1rem; opacity: 0.65; text-decoration: line-through; margin-right: 8px;"><del>${CONFIG.currencySymbol}${product.originalPrice.toFixed(2)}</del></span>
        <span>${CONFIG.currencySymbol}${product.price.toFixed(2)}</span>
      `;
    } else {
      modalPriceEl.textContent = `${CONFIG.currencySymbol}${product.price.toFixed(2)}`;
    }
  }

  const modalDeliveryEl = document.getElementById('modal-delivery-notice');
  if (modalDeliveryEl) {
    if (product.freeDelivery) {
      modalDeliveryEl.style.display = 'inline-flex';
      modalDeliveryEl.innerHTML = `<i class="fa-solid fa-truck-fast"></i> <span><strong>Envío Gratis incluido:</strong> Consultar cobertura de entrega</span>`;
    } else {
      modalDeliveryEl.style.display = 'none';
    }
  }

  document.getElementById('modal-category').textContent = product.categoryLabel;
  document.getElementById('modal-desc').textContent = product.description;

  const featuresList = document.getElementById('modal-features');
  if (featuresList) {
    featuresList.innerHTML = (product.flowers || []).map(f => `<li><i class="fa-solid fa-check"></i> ${f}</li>`).join('');
  }

  const btnAdd = document.getElementById('modal-btn-add');
  const btnWa = document.getElementById('modal-btn-wa');

  if (btnAdd) {
    btnAdd.innerHTML = isQuote
      ? `<i class="fa-solid fa-bag-shopping"></i> <span>Añadir para Cotizar</span>`
      : `<i class="fa-solid fa-bag-shopping"></i> <span>Añadir al Carrito</span>`;
    btnAdd.onclick = () => {
      addToCart(product.id, true);
      closeProductModal();
    };
  }

  if (btnWa) {
    btnWa.innerHTML = isQuote
      ? `<i class="fa-brands fa-whatsapp"></i> <span>Cotizar por WhatsApp</span>`
      : `<i class="fa-brands fa-whatsapp"></i> <span>Pedir Directo</span>`;
    btnWa.onclick = () => {
      orderDirectWhatsApp(product.id);
    };
  }

  modalOverlay.classList.add('active');
  modalOverlay.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
};

window.closeProductModal = function() {
  const modalOverlay = document.getElementById('product-modal-overlay');
  if (modalOverlay) {
    modalOverlay.classList.remove('active');
    modalOverlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
};

// ==========================================================================
// TOAST & EVENT LISTENERS GLOBALES
// ==========================================================================
let toastTimer = null;
function showToast(message) {
  const toast = document.getElementById('toast-notice');
  const msgEl = document.getElementById('toast-message');
  if (!toast || !msgEl) return;
  msgEl.textContent = message;
  toast.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

function setupEventListeners() {
  document.querySelectorAll('.filter-tab').forEach(tab => {
    tab.addEventListener('click', () => setFilter(tab.dataset.filter));
  });

  const searchInput = document.getElementById('catalog-search');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      renderProducts();
    });
  }

  const headerSearchBtn = document.getElementById('btn-header-search');
  if (headerSearchBtn && searchInput) {
    headerSearchBtn.addEventListener('click', () => {
      const catalogSection = document.getElementById('catalogo');
      if (catalogSection) catalogSection.scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => searchInput.focus(), 350);
    });
  }

  const btnCheckout = document.getElementById('btn-checkout-wa');
  if (btnCheckout) {
    btnCheckout.addEventListener('click', checkoutViaWhatsApp);
  }

  ['delivery-name', 'delivery-address', 'delivery-phone', 'pickup-name', 'pickup-phone'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', () => {
        el.style.borderColor = '';
      });
    }
  });

  // Sticky Header + Fallback de progreso scroll-driven para navegadores sin animation-timeline
  const header = document.getElementById('main-header');
  const progressFill = document.getElementById('scroll-progress-fill');
  const supportsScrollTimeline = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('animation-timeline: scroll()');

  window.addEventListener('scroll', () => {
    if (header) {
      header.classList.toggle('scrolled', window.scrollY > 24);
    }
    if (!supportsScrollTimeline && progressFill) {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
      progressFill.style.transform = `scaleX(${ratio})`;
    }
  }, { passive: true });

  const marqueeClose = document.getElementById('marquee-close-btn');
  const marqueeBar = document.getElementById('top-marquee');
  if (marqueeClose && marqueeBar) {
    marqueeClose.addEventListener('click', () => {
      marqueeBar.style.display = 'none';
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeMobileNav();
      closeCartDrawer();
      closeProductModal();
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 1120) {
      closeMobileNav();
    }
  });

  const promoForm = document.getElementById('promo-form');
  if (promoForm) {
    promoForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const emailInput = document.getElementById('promo-email');
      if (emailInput && emailInput.value.trim()) {
        showToast('Registro exitoso para promociones exclusivas');
        emailInput.value = '';
      }
    });
  }
}

// ==========================================================================
// ALERTA DE PRODUCTO POPULAR EN VIVO
// ==========================================================================
const POPULAR_DEMAND_ITEMS = [
  {
    id: 'ramo-adriana',
    title: 'Ramo Adriana en Tendencia',
    text: 'Tulipanes y peonía de corte exclusivo. Oferta especial de S/. 129.90.',
    image: 'assets/products/ramo-adriana.webp'
  },
  {
    id: 'ramo-con-cinco-peonias',
    title: 'Ramo de Gala 5 Peonías',
    text: 'Edición exclusiva de 5 peonías importadas. Oferta especial de S/. 349.90.',
    image: 'assets/products/ramo-con-cinco-peonias.webp'
  },
  {
    id: 'ramo-buchon-frase',
    title: 'Ramo Buchón con Frase Personalizada',
    text: '25 rosas de exportación con mensaje grabado en cinta.',
    image: 'assets/products/ramo-buchon-frase.webp'
  },
  {
    id: 'ramo-gatito',
    title: 'Ramo Gatito de Autor',
    text: 'Girasoles frescos y tierno peluche gatito. Tendencia de la semana.',
    image: 'assets/products/ramo-gatito.webp'
  }
];

let demandAlertTimer = null;
let currentDemandIndex = 0;
let demandAlertDismissed = false;
let demandAutoHideTimer = null;

function initLiveDemandAlert() {
  const elAlert = document.getElementById('live-popular-alert');
  if (!elAlert) return;

  elAlert.addEventListener('mouseenter', () => {
    if (demandAutoHideTimer) { clearTimeout(demandAutoHideTimer); demandAutoHideTimer = null; }
    if (demandAlertTimer) clearTimeout(demandAlertTimer);
  });

  elAlert.addEventListener('mouseleave', () => {
    if (!demandAlertDismissed) scheduleNextDemandAlert();
  });

  setTimeout(() => {
    if (!demandAlertDismissed) showNextDemandAlert();
  }, 18000);
}

function scheduleNextDemandAlert() {
  if (demandAlertTimer) clearTimeout(demandAlertTimer);
  demandAlertTimer = setTimeout(() => {
    if (!demandAlertDismissed) showNextDemandAlert();
  }, 42000);
}

function showNextDemandAlert() {
  if (demandAlertDismissed) return;
  const elAlert = document.getElementById('live-popular-alert');
  if (!elAlert) return;

  if (document.body.style.overflow === 'hidden') {
    scheduleNextDemandAlert();
    return;
  }

  const item = POPULAR_DEMAND_ITEMS[currentDemandIndex];
  currentDemandIndex = (currentDemandIndex + 1) % POPULAR_DEMAND_ITEMS.length;

  const elImg = document.getElementById('demand-img');
  const elTitle = document.getElementById('demand-title');
  const elText = document.getElementById('demand-text');
  const elBtn = document.getElementById('demand-view-btn');

  if (elImg) {
    elImg.src = item.image;
    elImg.alt = item.title;
  }
  if (elTitle) elTitle.textContent = item.title;
  if (elText) elText.textContent = item.text;
  if (elBtn) {
    elBtn.onclick = () => openProductModal(item.id);
  }

  elAlert.classList.add('show');

  if (demandAutoHideTimer) clearTimeout(demandAutoHideTimer);
  demandAutoHideTimer = setTimeout(() => {
    if (!demandAlertDismissed && elAlert.classList.contains('show')) {
      elAlert.classList.remove('show');
      scheduleNextDemandAlert();
    }
  }, 5500);
}

window.dismissLiveDemandAlert = function() {
  demandAlertDismissed = true;
  const elAlert = document.getElementById('live-popular-alert');
  if (elAlert) elAlert.classList.remove('show');
  if (demandAlertTimer) { clearTimeout(demandAlertTimer); demandAlertTimer = null; }
  if (demandAutoHideTimer) { clearTimeout(demandAutoHideTimer); demandAutoHideTimer = null; }
};
